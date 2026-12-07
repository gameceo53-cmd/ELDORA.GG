import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { orders, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { and, eq, inArray, or, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, activeOrderCount: 0 });
  }

  const countRow = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(
      and(
        or(eq(orders.buyerId, user.id), eq(orders.sellerId, user.id)),
        inArray(orders.status, ["escrow_funded", "delivered", "disputed"])
      )
    );

  return NextResponse.json({
    user,
    activeOrderCount: countRow[0]?.count ?? 0,
  });
}

const updateProfileSchema = z.object({
  upgradeToSeller: z.boolean().optional(),
  bio: z.string().max(400).optional(),
  isOnline: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid profile data" }, { status: 400 });
    }

    const updates: Partial<typeof users.$inferInsert> = {};
    if (parsed.data.upgradeToSeller) {
      updates.role = "seller";
      updates.isVerifiedSeller = true;
    }
    if (parsed.data.bio !== undefined) {
      updates.bio = parsed.data.bio.trim();
    }
    if (parsed.data.isOnline !== undefined) {
      updates.isOnline = parsed.data.isOnline;
    }

    if (Object.keys(updates).length > 0) {
      await db.update(users).set(updates).where(eq(users.id, user.id));
    }

    const refreshed = await getCurrentUser();
    return NextResponse.json({ user: refreshed });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
