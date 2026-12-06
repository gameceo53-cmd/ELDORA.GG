import React from "react";
import { HomeClient } from "@/components/HomeClient";
import {
  getGamesWithStats,
  getRecentReviews,
  queryListings,
} from "@/lib/queries";
import { db } from "@/db";
import { listings } from "@/db/schema";
import { and, eq, gte, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let games: Awaited<ReturnType<typeof getGamesWithStats>> = [];
  let featuredListings: Awaited<ReturnType<typeof queryListings>> = [];
  let recentReviews: Awaited<ReturnType<typeof getRecentReviews>> = [];
  let totalOffersCount = 0;

  try {
    const [g, f, r, cnt] = await Promise.all([
      getGamesWithStats(),
      queryListings({ limit: 24, sort: "recommended" }),
      getRecentReviews(8),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(listings)
        .where(and(eq(listings.isActive, true), gte(listings.stockQuantity, 1))),
    ]);
    games = g;
    featuredListings = f;
    recentReviews = r;
    totalOffersCount = cnt[0]?.count ?? f.length;
  } catch (err) {
    console.error("Homepage DB load warning:", err);
  }

  return (
    <HomeClient
      games={games}
      featuredListings={featuredListings}
      reviews={recentReviews}
      totalOffersCount={totalOffersCount}
    />
  );
}

