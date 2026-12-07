import React from "react";
import { notFound } from "next/navigation";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { VALID_CATEGORIES } from "@/lib/constants";
import { getGamesWithStats, queryListings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function GameCategoryPage({
  params,
}: {
  params: Promise<{ slug: string; category: string }>;
}) {
  const { slug, category } = await params;

  if (!VALID_CATEGORIES.has(category)) {
    notFound();
  }

  const allGames = await getGamesWithStats();
  const activeGame = allGames.find((g) => g.slug === slug);
  if (!activeGame) {
    notFound();
  }

  const initialListings = await queryListings({
    gameSlug: slug,
    category,
    sort: category === "currency" ? "price_asc" : "recommended",
    limit: 60,
  });

  return (
    <CatalogBrowser
      initialListings={initialListings}
      allGames={allGames}
      activeGame={activeGame}
      activeCategory={category}
    />
  );
}
