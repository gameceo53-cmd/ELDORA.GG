import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getRecentReviews, queryListings } from "@/lib/queries";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;
    const decoded = decodeURIComponent(username);

    const [seller] = await db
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
      .where(eq(users.username, decoded))
      .limit(1);

    if (!seller) {
      return NextResponse.json({ error: "Seller not found" }, { status: 404 });
    }

    const [sellerListings, sellerReviews] = await Promise.all([
      queryListings({ sellerId: seller.id, limit: 60 }),
      getRecentReviews(30, seller.id),
    ]);

    return NextResponse.json({
      seller,
      listings: sellerListings,
      reviews: sellerReviews,
    });
  } catch (err) {
    console.error("GET /api/sellers/[username] error:", err);
    return NextResponse.json({ error: "Failed to load seller" }, { status: 500 });
  }
}
