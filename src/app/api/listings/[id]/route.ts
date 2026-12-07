import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { games, listings, orders, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getRecentReviews } from "@/lib/queries";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const rows = await db
      .select({
        listing: listings,
        game: games,
        seller: {
          id: users.id,
          username: users.username,
          avatarColor: users.avatarColor,
          bio: users.bio,
          isOnline: users.isOnline,
          isVerifiedSeller: users.isVerifiedSeller,
          sellerLevel: users.sellerLevel,
          sellerRating: users.sellerRating,
          completedOrders: users.completedOrders,
          avgDeliveryMinutes: users.avgDeliveryMinutes,
          createdAt: users.createdAt,
        },
      })
      .from(listings)
      .innerJoin(games, eq(listings.gameId, games.id))
      .innerJoin(users, eq(listings.sellerId, users.id))
      .where(eq(listings.id, id))
      .limit(1);

    if (rows.length === 0) {
      return NextResponse.json({ error: "Offer not found" }, { status: 404 });
    }

    // Increment view counter in background
    await db
      .update(listings)
      .set({ viewsCount: sql`${listings.viewsCount} + 1` })
      .where(eq(listings.id, id));

    const item = rows[0];
    const sellerReviews = await getRecentReviews(6, item.seller.id);

    return NextResponse.json({
      listing: item.listing,
      game: item.game,
      seller: item.seller,
      reviews: sellerReviews,
    });
  } catch (err) {
    console.error("GET /api/listings/[id] error:", err);
    return NextResponse.json({ error: "Failed to load offer" }, { status: 500 });
  }
}

const updateListingSchema = z.object({
  title: z.string().min(6).max(160).optional(),
  description: z.string().min(15).max(3000).optional(),
  price: z.coerce.number().positive().max(50000).optional(),
  stockQuantity: z.coerce.number().int().min(0).max(100000).optional(),
  minQuantity: z.coerce.number().int().min(1).max(10000).optional(),
  deliveryTimeMinutes: z.coerce.number().int().min(1).max(2880).optional(),
  deliveryType: z.enum(["instant", "manual"]).optional(),
  serverRegion: z.string().min(1).max(40).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const existing = await db
      .select()
      .from(listings)
      .where(eq(listings.id, id))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (existing[0].sellerId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = updateListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updates: Partial<typeof listings.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (d.title !== undefined) updates.title = d.title.trim();
    if (d.description !== undefined) updates.description = d.description.trim();
    if (d.price !== undefined) updates.price = d.price.toFixed(4);
    if (d.stockQuantity !== undefined) updates.stockQuantity = d.stockQuantity;
    if (d.minQuantity !== undefined) updates.minQuantity = d.minQuantity;
    if (d.deliveryTimeMinutes !== undefined)
      updates.deliveryTimeMinutes = d.deliveryTimeMinutes;
    if (d.deliveryType !== undefined) updates.deliveryType = d.deliveryType;
    if (d.serverRegion !== undefined) updates.serverRegion = d.serverRegion.trim();
    if (d.isActive !== undefined) updates.isActive = d.isActive;

    const updated = await db
      .update(listings)
      .set(updates)
      .where(eq(listings.id, id))
      .returning();

    return NextResponse.json({ listing: updated[0] });
  } catch (err) {
    console.error("PATCH /api/listings/[id] error:", err);
    return NextResponse.json({ error: "Failed to update listing" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const existing = await db
      .select()
      .from(listings)
      .where(eq(listings.id, id))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (existing[0].sellerId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Check if any orders reference this listing (FK restrict)
    const linkedOrders = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.listingId, id))
      .limit(1);

    if (linkedOrders.length > 0) {
      // Soft-archive so order history remains intact
      await db
        .update(listings)
        .set({ isActive: false, stockQuantity: 0, updatedAt: new Date() })
        .where(eq(listings.id, id));
      return NextResponse.json({
        ok: true,
        archived: true,
        message: "Listing paused & archived (linked to historical orders).",
      });
    }

    await db.delete(listings).where(eq(listings.id, id));
    return NextResponse.json({ ok: true, deleted: true });
  } catch (err) {
    console.error("DELETE /api/listings/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete listing" }, { status: 500 });
  }
}
