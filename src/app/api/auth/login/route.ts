import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, verifyPassword } from "@/lib/auth";
import { eq, or } from "drizzle-orm";

const loginSchema = z.object({
  identifier: z.string().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    // Accept either `identifier` or `email` for flexibility
    const normalized = {
      identifier: body.identifier ?? body.email ?? "",
      password: body.password ?? "",
    };
    const parsed = loginSchema.safeParse(normalized);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
        { status: 400 }
      );
    }

    const idTrim = parsed.data.identifier.trim();
    const idLower = idTrim.toLowerCase();

    const rows = await db
      .select()
      .from(users)
      .where(or(eq(users.email, idLower), eq(users.username, idTrim)))
      .limit(1);

    const user = rows[0];
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email/username or password." },
        { status: 401 }
      );
    }

    await db
      .update(users)
      .set({ isOnline: true })
      .where(eq(users.id, user.id));

    await createSession(user.id);

    return NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        avatarColor: user.avatarColor,
        isVerifiedSeller: user.isVerifiedSeller,
        sellerLevel: user.sellerLevel,
        sellerRating: user.sellerRating,
        completedOrders: user.completedOrders,
        walletBalance: user.walletBalance,
        escrowBalance: user.escrowBalance,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
