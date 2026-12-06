import { db } from "@/db";
import { games, listings, reviews, users } from "@/db/schema";
import { and, asc, desc, eq, gte, ilike, lte, or, sql } from "drizzle-orm";

export type GameWithStats = {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  coverImage: string;
  accentColor: string;
  isPopular: boolean;
  isTrending: boolean;
  currencyUnit: string;
  servers: string[];
  platforms: string[];
  supportedCategories: string[];
  sortOrder: number;
  activeOfferCount: number;
  startingPrice: number | null;
  categoryCounts: Record<string, number>;
};

export type ListingCardData = {
  id: string;
  gameId: string;
  gameSlug: string;
  gameName: string;
  gameShortName: string;
  gameCoverImage: string;
  gameAccentColor: string;
  category: string;
  title: string;
  description: string;
  price: string;
  originalPrice: string | null;
  unitLabel: string;
  stockQuantity: number;
  minQuantity: number;
  deliveryTimeMinutes: number;
  deliveryType: string;
  serverRegion: string;
  platform: string;
  warrantyDays: number;
  attributes: Record<string, string>;
  thumbnailUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  soldCount: number;
  viewsCount: number;
  createdAt: string;
  seller: {
    id: string;
    username: string;
    avatarColor: string;
    isOnline: boolean;
    isVerifiedSeller: boolean;
    sellerLevel: number;
    sellerRating: number;
    completedOrders: number;
    avgDeliveryMinutes: number;
  };
};

export async function getGamesWithStats(): Promise<GameWithStats[]> {
  const allGames = await db
    .select()
    .from(games)
    .orderBy(asc(games.sortOrder), asc(games.name));

  const counts = await db
    .select({
      gameId: listings.gameId,
      category: listings.category,
      count: sql<number>`count(*)::int`,
      minPrice: sql<string>`min(${listings.price})::text`,
    })
    .from(listings)
    .where(and(eq(listings.isActive, true), gte(listings.stockQuantity, 1)))
    .groupBy(listings.gameId, listings.category);

  const countMap = new Map<
    string,
    { total: number; minPrice: number | null; byCat: Record<string, number> }
  >();

  for (const row of counts) {
    const existing = countMap.get(row.gameId) ?? {
      total: 0,
      minPrice: null,
      byCat: {},
    };
    existing.total += row.count;
    existing.byCat[row.category] = row.count;
    const p = parseFloat(row.minPrice);
    if (Number.isFinite(p) && (existing.minPrice === null || p < existing.minPrice)) {
      existing.minPrice = p;
    }
    countMap.set(row.gameId, existing);
  }

  return allGames.map((g) => {
    const st = countMap.get(g.id);
    return {
      ...g,
      activeOfferCount: st?.total ?? 0,
      startingPrice: st?.minPrice ?? null,
      categoryCounts: st?.byCat ?? {},
    };
  });
}

export type ListingQueryFilters = {
  gameSlug?: string;
  category?: string;
  q?: string;
  server?: string;
  platform?: string;
  instantOnly?: boolean;
  onlineOnly?: boolean;
  featuredOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
  minStock?: number;
  sellerId?: string;
  sort?: string;
  limit?: number;
  includeInactive?: boolean;
};

export async function queryListings(
  filters: ListingQueryFilters = {}
): Promise<ListingCardData[]> {
  const conditions = [];

  if (!filters.includeInactive) {
    conditions.push(eq(listings.isActive, true));
    conditions.push(gte(listings.stockQuantity, filters.minStock ?? 1));
  } else if (filters.minStock) {
    conditions.push(gte(listings.stockQuantity, filters.minStock));
  }

  if (filters.gameSlug) {
    conditions.push(eq(games.slug, filters.gameSlug));
  }
  if (filters.category) {
    conditions.push(eq(listings.category, filters.category));
  }
  if (filters.sellerId) {
    conditions.push(eq(listings.sellerId, filters.sellerId));
  }
  if (filters.server && filters.server !== "all") {
    conditions.push(eq(listings.serverRegion, filters.server));
  }
  if (filters.platform && filters.platform !== "all") {
    conditions.push(eq(listings.platform, filters.platform));
  }
  if (filters.instantOnly) {
    conditions.push(eq(listings.deliveryType, "instant"));
  }
  if (filters.onlineOnly) {
    conditions.push(eq(users.isOnline, true));
  }
  if (filters.featuredOnly) {
    conditions.push(eq(listings.isFeatured, true));
  }
  if (filters.minPrice !== undefined && Number.isFinite(filters.minPrice)) {
    conditions.push(gte(sql`${listings.price}::numeric`, filters.minPrice));
  }
  if (filters.maxPrice !== undefined && Number.isFinite(filters.maxPrice)) {
    conditions.push(lte(sql`${listings.price}::numeric`, filters.maxPrice));
  }
  if (filters.q && filters.q.trim().length > 0) {
    const pattern = `%${filters.q.trim()}%`;
    conditions.push(
      or(
        ilike(listings.title, pattern),
        ilike(listings.description, pattern),
        ilike(games.name, pattern),
        ilike(games.shortName, pattern),
        ilike(users.username, pattern),
        ilike(listings.serverRegion, pattern)
      )
    );
  }

  let orderByClauses;
  switch (filters.sort) {
    case "price_asc":
      orderByClauses = [asc(sql`${listings.price}::numeric`), desc(users.sellerRating)];
      break;
    case "price_desc":
      orderByClauses = [desc(sql`${listings.price}::numeric`), desc(users.sellerRating)];
      break;
    case "delivery_asc":
      orderByClauses = [asc(listings.deliveryTimeMinutes), desc(users.isOnline)];
      break;
    case "rating_desc":
      orderByClauses = [desc(users.sellerRating), desc(users.completedOrders)];
      break;
    case "newest":
      orderByClauses = [desc(listings.createdAt)];
      break;
    default:
      orderByClauses = [
        desc(listings.isFeatured),
        desc(users.isOnline),
        desc(listings.soldCount),
        asc(sql`${listings.price}::numeric`),
      ];
      break;
  }

  const rows = await db
    .select({
      id: listings.id,
      gameId: listings.gameId,
      gameSlug: games.slug,
      gameName: games.name,
      gameShortName: games.shortName,
      gameCoverImage: games.coverImage,
      gameAccentColor: games.accentColor,
      category: listings.category,
      title: listings.title,
      description: listings.description,
      price: listings.price,
      originalPrice: listings.originalPrice,
      unitLabel: listings.unitLabel,
      stockQuantity: listings.stockQuantity,
      minQuantity: listings.minQuantity,
      deliveryTimeMinutes: listings.deliveryTimeMinutes,
      deliveryType: listings.deliveryType,
      serverRegion: listings.serverRegion,
      platform: listings.platform,
      warrantyDays: listings.warrantyDays,
      attributes: listings.attributes,
      thumbnailUrl: listings.thumbnailUrl,
      isFeatured: listings.isFeatured,
      isActive: listings.isActive,
      soldCount: listings.soldCount,
      viewsCount: listings.viewsCount,
      createdAt: listings.createdAt,
      sellerId: users.id,
      sellerUsername: users.username,
      sellerAvatarColor: users.avatarColor,
      sellerIsOnline: users.isOnline,
      sellerIsVerified: users.isVerifiedSeller,
      sellerLevel: users.sellerLevel,
      sellerRating: users.sellerRating,
      sellerCompletedOrders: users.completedOrders,
      sellerAvgDelivery: users.avgDeliveryMinutes,
    })
    .from(listings)
    .innerJoin(games, eq(listings.gameId, games.id))
    .innerJoin(users, eq(listings.sellerId, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(...orderByClauses)
    .limit(filters.limit ?? 60);

  return rows.map((r) => ({
    id: r.id,
    gameId: r.gameId,
    gameSlug: r.gameSlug,
    gameName: r.gameName,
    gameShortName: r.gameShortName,
    gameCoverImage: r.gameCoverImage,
    gameAccentColor: r.gameAccentColor,
    category: r.category,
    title: r.title,
    description: r.description,
    price: r.price,
    originalPrice: r.originalPrice,
    unitLabel: r.unitLabel,
    stockQuantity: r.stockQuantity,
    minQuantity: r.minQuantity,
    deliveryTimeMinutes: r.deliveryTimeMinutes,
    deliveryType: r.deliveryType,
    serverRegion: r.serverRegion,
    platform: r.platform,
    warrantyDays: r.warrantyDays,
    attributes: r.attributes ?? {},
    thumbnailUrl: r.thumbnailUrl,
    isFeatured: r.isFeatured,
    isActive: r.isActive,
    soldCount: r.soldCount,
    viewsCount: r.viewsCount,
    createdAt: r.createdAt.toISOString(),
    seller: {
      id: r.sellerId,
      username: r.sellerUsername,
      avatarColor: r.sellerAvatarColor,
      isOnline: r.sellerIsOnline,
      isVerifiedSeller: r.sellerIsVerified,
      sellerLevel: r.sellerLevel,
      sellerRating: r.sellerRating,
      completedOrders: r.sellerCompletedOrders,
      avgDeliveryMinutes: r.sellerAvgDelivery,
    },
  }));
}

export async function getRecentReviews(limit = 8, sellerId?: string) {
  const buyerAlias = users;
  const rows = await db
    .select({
      id: reviews.id,
      orderId: reviews.orderId,
      sellerId: reviews.sellerId,
      gameName: reviews.gameName,
      category: reviews.category,
      rating: reviews.rating,
      isPositive: reviews.isPositive,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      buyerUsername: buyerAlias.username,
      buyerAvatarColor: buyerAlias.avatarColor,
    })
    .from(reviews)
    .innerJoin(buyerAlias, eq(reviews.buyerId, buyerAlias.id))
    .where(sellerId ? eq(reviews.sellerId, sellerId) : undefined)
    .orderBy(desc(reviews.createdAt))
    .limit(limit);

  // Also grab seller usernames cleanly
  const allSellers = await db
    .select({ id: users.id, username: users.username })
    .from(users);
  const sellerMap = new Map(allSellers.map((s) => [s.id, s.username]));

  return rows.map((r) => ({
    id: r.id,
    orderId: r.orderId,
    sellerId: r.sellerId,
    sellerUsername: sellerMap.get(r.sellerId) ?? "VerifiedSeller",
    gameName: r.gameName,
    category: r.category,
    rating: r.rating,
    isPositive: r.isPositive,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
    buyerUsername: r.buyerUsername,
    buyerAvatarColor: r.buyerAvatarColor,
  }));
}
