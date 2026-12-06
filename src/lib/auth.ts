import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { and, eq, gt } from "drizzle-orm";

export const SESSION_COOKIE_NAME = "eldora_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    id: token,
    userId,
    expiresAt,
  });

  const hdrs = await headers();
  const isHttps =
    hdrs.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    expires: expiresAt,
  });

  return { token, expiresAt };
}

export async function destroySession() {
  const hdrs = await headers();
  const isHttps =
    hdrs.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.id, token));
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    expires: new Date(0),
  });
}

export type PublicUser = {
  id: string;
  username: string;
  email: string;
  role: string;
  avatarColor: string;
  bio: string | null;
  isOnline: boolean;
  isVerifiedSeller: boolean;
  sellerLevel: number;
  sellerRating: number;
  completedOrders: number;
  avgDeliveryMinutes: number;
  walletBalance: string;
  escrowBalance: string;
  createdAt: Date;
};

export async function getCurrentUser(): Promise<PublicUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const now = new Date();
    const rows = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        role: users.role,
        avatarColor: users.avatarColor,
        bio: users.bio,
        isOnline: users.isOnline,
        isVerifiedSeller: users.isVerifiedSeller,
        sellerLevel: users.sellerLevel,
        sellerRating: users.sellerRating,
        completedOrders: users.completedOrders,
        avgDeliveryMinutes: users.avgDeliveryMinutes,
        walletBalance: users.walletBalance,
        escrowBalance: users.escrowBalance,
        createdAt: users.createdAt,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.id, token), gt(sessions.expiresAt, now)))
      .limit(1);

    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export function sanitizeUsername(input: string): string {
  return input.trim().replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 28);
}

export function generateOrderNumber(): string {
  const num = crypto.randomInt(100000, 999999);
  return `ELD-${num}`;
}
