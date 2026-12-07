import React from "react";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { games, listings, users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getRecentReviews, queryListings } from "@/lib/queries";
import { OfferDetailClient } from "@/components/OfferDetailClient";

export const dynamic = "force-dynamic";

export default async function OfferDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ qty?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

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
    notFound();
  }

  const row = rows[0];

  // Bump views safely
  await db
    .update(listings)
    .set({ viewsCount: sql`${listings.viewsCount} + 1` })
    .where(eq(listings.id, id));

  const [sellerReviews, sameGameOffers] = await Promise.all([
    getRecentReviews(6, row.seller.id),
    queryListings({ gameSlug: row.game.slug, limit: 8 }),
  ]);

  const similarOffers = sameGameOffers
    .filter((o) => o.id !== row.listing.id)
    .slice(0, 4);

  const initialQty = sp.qty ? parseInt(sp.qty, 10) : undefined;

  return (
    <OfferDetailClient
      offer={{
        ...row.listing,
        attributes: row.listing.attributes ?? {},
        createdAt: row.listing.createdAt.toISOString(),
      }}
      game={row.game}
      seller={{
        ...row.seller,
        createdAt: row.seller.createdAt.toISOString(),
      }}
      reviews={sellerReviews}
      similarOffers={similarOffers}
      initialQty={Number.isFinite(initialQty) ? initialQty : undefined}
    />
  );
}
