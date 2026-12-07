import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { orders, reviews, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getRecentReviews } from "@/lib/queries";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sellerId = searchParams.get("sellerId") ?? undefined;
    const limit = Math.min(30, parseInt(searchParams.get("limit") ?? "12", 10) || 12);
    const data = await getRecentReviews(limit, sellerId);
    return NextResponse.json({ reviews: data });
  } catch (err) {
    console.error("GET /api/reviews error:", err);
    return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 500 });
  }
}

const createReviewSchema = z.object({
  orderId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "Please write at least 5 characters.").max(600),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid review data" },
        { status: 400 }
      );
    }

    const { orderId, rating, comment } = parsed.data;

    const result = await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, orderId))
        .limit(1);

      if (!order) {
        return { error: "Order not found", status: 404 as const };
      }
      if (order.buyerId !== user.id) {
        return { error: "Only the buyer can leave a review.", status: 403 as const };
      }
      if (order.status !== "completed") {
        return { error: "Please confirm delivery before reviewing.", status: 400 as const };
      }
      if (order.hasReview) {
        return { error: "You have already reviewed this order.", status: 409 as const };
      }

      const isPositive = rating >= 4;
      const [created] = await tx
        .insert(reviews)
        .values({
          id: `rev-${crypto.randomUUID().slice(0, 12)}`,
          orderId,
          sellerId: order.sellerId,
          buyerId: user.id,
          gameName: order.gameNameSnapshot,
          category: order.categorySnapshot,
          rating,
          isPositive,
          comment,
        })
        .returning();

      await tx
        .update(orders)
        .set({ hasReview: true, updatedAt: new Date() })
        .where(eq(orders.id, orderId));

      // Recalculate seller positive rating percentage cleanly
      const stats = await tx
        .select({
          total: sql<number>`count(*)::int`,
          positive: sql<number>`sum(case when ${reviews.isPositive} then 1 else 0 end)::int`,
          avgStars: sql<number>`avg(${reviews.rating})::float`,
        })
        .from(reviews)
        .where(eq(reviews.sellerId, order.sellerId));

      const s = stats[0];
      if (s && s.total > 0) {
        const pct = Math.round(((s.avgStars / 5) * 100) * 10) / 10;
        await tx
          .update(users)
          .set({ sellerRating: Math.min(100, Math.max(50, pct)) })
          .where(eq(users.id, order.sellerId));
      }

      return { review: created, status: 201 as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ review: result.review }, { status: 201 });
  } catch (err) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
