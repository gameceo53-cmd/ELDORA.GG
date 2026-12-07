import React from "react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { VALID_CATEGORIES } from "@/lib/constants";
import { getGamesWithStats, queryListings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; game?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const category =
    sp.category && VALID_CATEGORIES.has(sp.category) ? sp.category : undefined;
  const q = sp.q?.trim() ?? "";

  const [allGames, initialListings] = await Promise.all([
    getGamesWithStats(),
    queryListings({
      category,
      gameSlug: sp.game,
      q: q || undefined,
      limit: 60,
    }),
  ]);

  return (
    <CatalogBrowser
      initialListings={initialListings}
      allGames={allGames}
      activeGame={null}
      activeCategory={category ?? null}
      initialQuery={q}
    />
  );
}
