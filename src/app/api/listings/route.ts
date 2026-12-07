import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { games, listings, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { VALID_CATEGORIES } from "@/lib/constants";
import { queryListings } from "@/lib/queries";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const mine = searchParams.get("mine") === "true";

    let sellerId = searchParams.get("sellerId") ?? undefined;
    let includeInactive = false;

    if (mine) {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      sellerId = user.id;
      includeInactive = true;
    }

    const minPriceRaw = searchParams.get("minPrice");
    const maxPriceRaw = searchParams.get("maxPrice");
    const minStockRaw = searchParams.get("minStock");
    const limitRaw = searchParams.get("limit");

    const results = await queryListings({
      gameSlug: searchParams.get("game") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      server: searchParams.get("server") ?? undefined,
      platform: searchParams.get("platform") ?? undefined,
      instantOnly: searchParams.get("instant") === "true",
      onlineOnly: searchParams.get("online") === "true",
      featuredOnly: searchParams.get("featured") === "true",
      minPrice: minPriceRaw ? parseFloat(minPriceRaw) : undefined,
      maxPrice: maxPriceRaw ? parseFloat(maxPriceRaw) : undefined,
      minStock: minStockRaw ? Math.max(1, parseInt(minStockRaw, 10) || 1) : undefined,
      sellerId,
      includeInactive,
      sort: searchParams.get("sort") ?? "recommended",
      limit: limitRaw ? Math.min(100, Math.max(1, parseInt(limitRaw, 10) || 40)) : 60,
    });

    return NextResponse.json({ listings: results });
  } catch (err) {
    console.error("GET /api/listings error:", err);
    return NextResponse.json({ error: "Failed to load listings" }, { status: 500 });
  }
}

const createListingSchema = z.object({
  gameId: z.string().min(1),
  category: z.string().refine((v) => VALID_CATEGORIES.has(v), "Invalid category"),
  title: z.string().min(6, "Title must be at least 6 characters").max(160),
  description: z.string().min(15, "Description must be at least 15 characters").max(3000),
  price: z.coerce.number().positive("Price must be greater than 0").max(50000),
  originalPrice: z.coerce.number().positive().max(50000).optional().nullable(),
  unitLabel: z.string().min(1).max(32).default("Account"),
  stockQuantity: z.coerce.number().int().min(1).max(100000).default(1),
  minQuantity: z.coerce.number().int().min(1).max(10000).default(1),
  deliveryTimeMinutes: z.coerce.number().int().min(1).max(2880).default(10),
  deliveryType: z.enum(["instant", "manual"]).default("manual"),
  serverRegion: z.string().min(1).max(40).default("Global"),
  platform: z.string().min(1).max(40).default("PC"),
  warrantyDays: z.coerce.number().int().min(5).max(90).default(14),
  attributes: z.record(z.string(), z.string()).optional().default({}),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to create a listing." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid listing payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.minQuantity > d.stockQuantity) {
      return NextResponse.json(
        { error: "Minimum order quantity cannot exceed available stock." },
        { status: 400 }
      );
    }

    const gameRows = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.id, d.gameId))
      .limit(1);

    if (gameRows.length === 0) {
      return NextResponse.json({ error: "Selected game not found." }, { status: 404 });
    }

    // Ensure user has seller status once they publish an offer
    if (user.role === "buyer") {
      await db
        .update(users)
        .set({ role: "seller", isVerifiedSeller: true })
        .where(eq(users.id, user.id));
    }

    // Clean attributes (drop empty keys/values, cap to 8 pairs)
    const cleanAttrs: Record<string, string> = {};
    for (const [k, v] of Object.entries(d.attributes ?? {})) {
      const ck = k.trim().slice(0, 24);
      const cv = v.trim().slice(0, 40);
      if (ck && cv && Object.keys(cleanAttrs).length < 8) {
        cleanAttrs[ck] = cv;
      }
    }

    const id = `lst-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date();

    await db.insert(listings).values({
      id,
      gameId: d.gameId,
      sellerId: user.id,
      category: d.category,
      title: d.title.trim(),
      description: d.description.trim(),
      price: d.price.toFixed(4),
      originalPrice:
        d.originalPrice && d.originalPrice > d.price
          ? d.originalPrice.toFixed(4)
          : null,
      unitLabel: d.unitLabel.trim(),
      stockQuantity: d.stockQuantity,
      minQuantity: d.minQuantity,
      deliveryTimeMinutes: d.deliveryType === "instant" ? Math.min(d.deliveryTimeMinutes, 5) : d.deliveryTimeMinutes,
      deliveryType: d.deliveryType,
      serverRegion: d.serverRegion.trim(),
      platform: d.platform.trim(),
      warrantyDays: d.warrantyDays,
      attributes: cleanAttrs,
      isFeatured: false,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ id, ok: true }, { status: 201 });
  } catch (err) {
    console.error("POST /api/listings error:", err);
    return NextResponse.json({ error: "Failed to create listing." }, { status: 500 });
  }
}
