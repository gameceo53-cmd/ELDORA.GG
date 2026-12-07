import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  games,
  listings,
  messages,
  orders,
  users,
  walletTransactions,
} from "@/db/schema";
import { generateOrderNumber, getCurrentUser } from "@/lib/auth";
import { calculatePlatformFee } from "@/lib/constants";
import { desc, eq, or, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const roleFilter = searchParams.get("role"); // 'buyer' | 'seller' | 'all'

    const whereClause =
      roleFilter === "buyer"
        ? eq(orders.buyerId, user.id)
        : roleFilter === "seller"
          ? eq(orders.sellerId, user.id)
          : or(eq(orders.buyerId, user.id), eq(orders.sellerId, user.id));

    const rows = await db
      .select()
      .from(orders)
      .where(whereClause)
      .orderBy(desc(orders.createdAt))
      .limit(100);

    const allUsers = await db
      .select({
        id: users.id,
        username: users.username,
        avatarColor: users.avatarColor,
        isOnline: users.isOnline,
        isVerifiedSeller: users.isVerifiedSeller,
        sellerRating: users.sellerRating,
      })
      .from(users);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));

    const allGames = await db
      .select({ slug: games.slug, coverImage: games.coverImage })
      .from(games);
    const gameImgMap = new Map(allGames.map((g) => [g.slug, g.coverImage]));

    const enriched = rows.map((o) => ({
      ...o,
      myRole: o.buyerId === user.id ? "buyer" : "seller",
      gameCoverImage: gameImgMap.get(o.gameSlugSnapshot) ?? "/images/hero-banner.jpg",
      buyer: userMap.get(o.buyerId) ?? null,
      seller: userMap.get(o.sellerId) ?? null,
    }));

    return NextResponse.json({ orders: enriched });
  } catch (err) {
    console.error("GET /api/orders error:", err);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}

const createOrderSchema = z.object({
  listingId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(100000).default(1),
  deliveryTarget: z
    .string()
    .min(2, "Please provide your in-game character name, ID, or delivery email.")
    .max(180),
  paymentMethod: z
    .enum(["wallet", "card", "apple_pay", "crypto"])
    .default("wallet"),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please log in to complete checkout with TradeShield™." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid order request" },
        { status: 400 }
      );
    }

    const { listingId, quantity, deliveryTarget, paymentMethod } = parsed.data;

    const result = await db.transaction(async (tx) => {
      const lRows = await tx
        .select({
          listing: listings,
          game: games,
        })
        .from(listings)
        .innerJoin(games, eq(listings.gameId, games.id))
        .where(eq(listings.id, listingId))
        .limit(1);

      if (lRows.length === 0) {
        return { error: "Offer no longer exists.", status: 404 as const };
      }

      const { listing, game } = lRows[0];

      if (!listing.isActive || listing.stockQuantity <= 0) {
        return { error: "This offer is currently out of stock.", status: 400 as const };
      }
      if (listing.sellerId === user.id) {
        return { error: "You cannot purchase your own listing.", status: 400 as const };
      }
      if (quantity < listing.minQuantity) {
        return {
          error: `Minimum order quantity is ${listing.minQuantity} × ${listing.unitLabel}.`,
          status: 400 as const,
        };
      }
      if (quantity > listing.stockQuantity) {
        return {
          error: `Only ${listing.stockQuantity} × ${listing.unitLabel} left in stock.`,
          status: 400 as const,
        };
      }

      const unitPriceNum = parseFloat(listing.price);
      const subtotal = Math.round(unitPriceNum * quantity * 100) / 100;
      const platformFee = calculatePlatformFee(subtotal);
      const total = Math.round((subtotal + platformFee) * 100) / 100;

      if (paymentMethod === "wallet") {
        const freshBuyer = await tx
          .select({ walletBalance: users.walletBalance })
          .from(users)
          .where(eq(users.id, user.id))
          .limit(1);
        const bal = parseFloat(freshBuyer[0]?.walletBalance ?? "0");
        if (bal < total) {
          return {
            error: `Insufficient Eldora Wallet balance ($${bal.toFixed(2)} available, $${total.toFixed(2)} needed). Top up your wallet or select Card / Crypto.`,
            status: 400 as const,
          };
        }

        await tx
          .update(users)
          .set({
            walletBalance: sql`(${users.walletBalance}::numeric - ${total})::numeric(12,2)`,
            escrowBalance: sql`(${users.escrowBalance}::numeric + ${total})::numeric(12,2)`,
          })
          .where(eq(users.id, user.id));
      } else {
        await tx
          .update(users)
          .set({
            escrowBalance: sql`(${users.escrowBalance}::numeric + ${total})::numeric(12,2)`,
          })
          .where(eq(users.id, user.id));
      }

      // Add subtotal to seller's pending escrow display
      await tx
        .update(users)
        .set({
          escrowBalance: sql`(${users.escrowBalance}::numeric + ${subtotal})::numeric(12,2)`,
        })
        .where(eq(users.id, listing.sellerId));

      // Deduct stock atomically
      const newStock = listing.stockQuantity - quantity;
      await tx
        .update(listings)
        .set({
          stockQuantity: newStock,
          soldCount: sql`${listings.soldCount} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(listings.id, listing.id));

      const orderId = `ord-${crypto.randomUUID().slice(0, 12)}`;
      const orderNumber = generateOrderNumber();

      const [created] = await tx
        .insert(orders)
        .values({
          id: orderId,
          orderNumber,
          listingId: listing.id,
          buyerId: user.id,
          sellerId: listing.sellerId,
          listingTitleSnapshot: listing.title,
          gameNameSnapshot: game.name,
          gameSlugSnapshot: game.slug,
          categorySnapshot: listing.category,
          unitLabelSnapshot: listing.unitLabel,
          quantity,
          unitPrice: listing.price,
          platformFee: platformFee.toFixed(2),
          totalPrice: total.toFixed(2),
          paymentMethod,
          deliveryTarget: deliveryTarget.trim(),
          status: "escrow_funded",
        })
        .returning();

      if (paymentMethod === "wallet") {
        await tx.insert(walletTransactions).values({
          id: `tx-${crypto.randomUUID()}`,
          userId: user.id,
          type: "purchase",
          amount: (-total).toFixed(2),
          description: `Order #${orderNumber} · ${game.shortName} (${quantity} × ${listing.unitLabel})`,
          orderId,
        });
      }

      await tx.insert(messages).values({
        id: `msg-${crypto.randomUUID()}`,
        orderId,
        senderId: user.id,
        isSystem: true,
        content: `TradeShield™ Escrow Active — $${total.toFixed(2)} is locked safely in Eldora Vault (${paymentMethod.replace("_", " ").toUpperCase()}). Delivery target: "${deliveryTarget.trim()}". ${listing.warrantyDays}-day protection applies.`,
      });

      return { order: created, status: 201 as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ order: result.order }, { status: 201 });
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json(
      { error: "Unable to create order right now." },
      { status: 500 }
    );
  }
}
