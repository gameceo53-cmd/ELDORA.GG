import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users, walletTransactions } from "@/db/schema";
import { createSession, hashPassword, sanitizeUsername } from "@/lib/auth";
import { eq, or } from "drizzle-orm";

const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").max(28),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  role: z.enum(["buyer", "seller"]).optional().default("buyer"),
});

const AVATAR_COLORS = [
  "#ffc20a",
  "#38bdf8",
  "#00c853",
  "#a855f7",
  "#f43f5e",
  "#f97316",
  "#14b8a6",
];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const cleanUsername = sanitizeUsername(parsed.data.username);
    if (cleanUsername.length < 3) {
      return NextResponse.json(
        { error: "Username may only contain letters, numbers, dots, dashes, and underscores." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();

    const existing = await db
      .select({ id: users.id, email: users.email, username: users.username })
      .from(users)
      .where(or(eq(users.email, email), eq(users.username, cleanUsername)))
      .limit(1);

    if (existing.length > 0) {
      const conflictField = existing[0].email === email ? "Email" : "Username";
      return NextResponse.json(
        { error: `${conflictField} is already registered.` },
        { status: 409 }
      );
    }

    const userId = `user-${crypto.randomUUID()}`;
    const avatarColor = AVATAR_COLORS[crypto.randomInt(0, AVATAR_COLORS.length)];
    const isSeller = parsed.data.role === "seller";

    await db.insert(users).values({
      id: userId,
      username: cleanUsername,
      email,
      passwordHash: hashPassword(parsed.data.password),
      role: isSeller ? "seller" : "buyer",
      avatarColor,
      bio: isSeller
        ? "Verified Eldora seller offering fast TradeShield™ protected delivery."
        : "Eldora gamer & verified marketplace member.",
      isOnline: true,
      isVerifiedSeller: isSeller,
      sellerLevel: 1,
      sellerRating: 100,
      completedOrders: 0,
      avgDeliveryMinutes: 10,
      walletBalance: "500.00",
      escrowBalance: "0.00",
    });

    await db.insert(walletTransactions).values({
      id: `tx-${crypto.randomUUID()}`,
      userId,
      type: "deposit",
      amount: "500.00",
      description: "Welcome Demo Wallet Credit (Ready for TradeShield™ Escrow)",
    });

    await createSession(userId);

    return NextResponse.json(
      {
        user: {
          id: userId,
          username: cleanUsername,
          email,
          role: isSeller ? "seller" : "buyer",
          avatarColor,
          isVerifiedSeller: isSeller,
          walletBalance: "500.00",
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Unable to complete registration right now." },
      { status: 500 }
    );
  }
}
