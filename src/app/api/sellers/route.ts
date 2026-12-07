import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sellers = await db
      .select({
        id: users.id,
        username: users.username,
        role: users.role,
        avatarColor: users.avatarColor,
        bio: users.bio,
        isOnline: users.isOnline,
        isVerifiedSeller: users.isVerifiedSeller,
        sellerLevel: users.sellerLevel,
        sellerRating: users.sellerRating,
        completedOrders: users.completedOrders,
        avgDeliveryMinutes: users.avgDeliveryMinutes,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.role, "seller"));

    return NextResponse.json({ sellers });
  } catch (err) {
    console.error("GET /api/sellers error:", err);
    return NextResponse.json({ error: "Failed to load sellers" }, { status: 500 });
  }
}
