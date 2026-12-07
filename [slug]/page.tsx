import { redirect, notFound } from "next/navigation";
import { getGamesWithStats } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function GameIndexRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const allGames = await getGamesWithStats();
  const game = allGames.find((g) => g.slug === slug);
  if (!game) notFound();
  const primaryCat = game.supportedCategories[0] ?? "accounts";
  redirect(`/games/${game.slug}/${primaryCat}`);
}
