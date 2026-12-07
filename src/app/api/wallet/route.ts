import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users, walletTransactions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { desc, eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const txs = await db
    .select()
    .from(walletTransactions)
    .where(eq(walletTransactions.userId, user.id))
    .orderBy(desc(walletTransactions.createdAt))
    .limit(40);

  return NextResponse.json({
    walletBalance: user.walletBalance,
    escrowBalance: user.escrowBalance,
    transactions: txs,
  });
}

const walletActionSchema = z.object({
  action: z.enum(["deposit", "withdrawal"]),
  amount: z.coerce.number().positive().min(5).max(10000),
  method: z.string().max(60).optional().default("Visa •••• 4242"),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = walletActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Amount must be between $5.00 and $10,000.00" },
        { status: 400 }
      );
    }

    const rounded = Math.round(parsed.data.amount * 100) / 100;
    const currentBal = parseFloat(user.walletBalance);

    if (parsed.data.action === "withdrawal" && rounded > currentBal) {
      return NextResponse.json(
        { error: "Insufficient available wallet balance for withdrawal." },
        { status: 400 }
      );
    }

    const delta = parsed.data.action === "deposit" ? rounded : -rounded;

    await db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({
          walletBalance: sql`(${users.walletBalance}::numeric + ${delta})::numeric(12,2)`,
        })
        .where(eq(users.id, user.id));

      await tx.insert(walletTransactions).values({
        id: `tx-${crypto.randomUUID()}`,
        userId: user.id,
        type: parsed.data.action,
        amount: delta.toFixed(2),
        description:
          parsed.data.action === "deposit"
            ? `Instant Wallet Top-Up · ${parsed.data.method} (0% Fee)`
            : `Payout Withdrawal · ${parsed.data.method}`,
      });
    });

    const refreshed = await getCurrentUser();
    const txs = await db
      .select()
      .from(walletTransactions)
      .where(eq(walletTransactions.userId, user.id))
      .orderBy(desc(walletTransactions.createdAt))
      .limit(40);

    return NextResponse.json({
      walletBalance: refreshed?.walletBalance ?? user.walletBalance,
      escrowBalance: refreshed?.escrowBalance ?? user.escrowBalance,
      transactions: txs,
    });
  } catch (err) {
    console.error("Wallet action error:", err);
    return NextResponse.json({ error: "Wallet operation failed" }, { status: 500 });
  }
}
