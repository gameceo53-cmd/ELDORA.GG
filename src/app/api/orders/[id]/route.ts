import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  games,
  listings,
  messages,
  orders,
  reviews,
  users,
  walletTransactions,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const rows = await db
      .select()
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);

    const order = rows[0];
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (
      order.buyerId !== user.id &&
      order.sellerId !== user.id &&
      user.role !== "admin"
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [buyer] = await db
      .select({
        id: users.id,
        username: users.username,
        avatarColor: users.avatarColor,
        isOnline: users.isOnline,
        completedOrders: users.completedOrders,
      })
      .from(users)
      .where(eq(users.id, order.buyerId))
      .limit(1);

    const [seller] = await db
      .select({
        id: users.id,
        username: users.username,
        avatarColor: users.avatarColor,
        isOnline: users.isOnline,
        isVerifiedSeller: users.isVerifiedSeller,
        sellerLevel: users.sellerLevel,
        sellerRating: users.sellerRating,
        completedOrders: users.completedOrders,
        avgDeliveryMinutes: users.avgDeliveryMinutes,
      })
      .from(users)
      .where(eq(users.id, order.sellerId))
      .limit(1);

    const [game] = await db
      .select({ coverImage: games.coverImage, slug: games.slug })
      .from(games)
      .where(eq(games.slug, order.gameSlugSnapshot))
      .limit(1);

    const [listing] = await db
      .select({
        id: listings.id,
        warrantyDays: listings.warrantyDays,
        deliveryType: listings.deliveryType,
        deliveryTimeMinutes: listings.deliveryTimeMinutes,
        serverRegion: listings.serverRegion,
        platform: listings.platform,
      })
      .from(listings)
      .where(eq(listings.id, order.listingId))
      .limit(1);

    const [existingReview] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.orderId, order.id))
      .limit(1);

    return NextResponse.json({
      order,
      myRole: order.buyerId === user.id ? "buyer" : "seller",
      buyer: buyer ?? null,
      seller: seller ?? null,
      gameCoverImage: game?.coverImage ?? "/images/hero-banner.jpg",
      listing: listing ?? null,
      review: existingReview ?? null,
    });
  } catch (err) {
    console.error("GET /api/orders/[id] error:", err);
    return NextResponse.json({ error: "Failed to load order" }, { status: 500 });
  }
}

const transitionSchema = z.object({
  action: z.enum(["deliver", "complete", "dispute", "cancel"]),
  deliveryProof: z.string().max(1500).optional(),
  disputeReason: z.string().max(1000).optional(),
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
    const body = await req.json();
    const parsed = transitionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid order action" }, { status: 400 });
    }

    const { action, deliveryProof, disputeReason } = parsed.data;

    const result = await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1);

      if (!order) {
        return { error: "Order not found", status: 404 as const };
      }

      const isBuyer = order.buyerId === user.id;
      const isSeller = order.sellerId === user.id;
      if (!isBuyer && !isSeller && user.role !== "admin") {
        return { error: "Forbidden", status: 403 as const };
      }

      const subtotal =
        Math.round(parseFloat(order.unitPrice) * order.quantity * 100) / 100;
      const total = parseFloat(order.totalPrice);

      if (action === "deliver") {
        if (!isSeller) {
          return { error: "Only the seller can mark this order delivered.", status: 403 as const };
        }
        if (order.status !== "escrow_funded") {
          return { error: "Order must be in escrow before marking delivered.", status: 400 as const };
        }
        const proofText = (deliveryProof ?? "").trim();
        if (proofText.length < 4) {
          return {
            error: "Please enter delivery credentials, code, or in-game trade proof.",
            status: 400 as const,
          };
        }

        const [updated] = await tx
          .update(orders)
          .set({
            status: "delivered",
            deliveryProof: proofText,
            deliveredAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(orders.id, id))
          .returning();

        await tx.insert(messages).values({
          id: `msg-${crypto.randomUUID()}`,
          orderId: id,
          senderId: user.id,
          isSystem: true,
          content:
            "Seller marked this order as DELIVERED. Please inspect your item/account using the secure Delivery Vault above, then confirm delivery to release TradeShield™ escrow.",
        });

        return { order: updated, status: 200 as const };
      }

      if (action === "complete") {
        if (!isBuyer) {
          return { error: "Only the buyer can confirm delivery & release funds.", status: 403 as const };
        }
        if (order.status !== "delivered" && order.status !== "escrow_funded") {
          return { error: "This order cannot be completed from its current status.", status: 400 as const };
        }

        const [updated] = await tx
          .update(orders)
          .set({
            status: "completed",
            completedAt: new Date(),
            deliveredAt: order.deliveredAt ?? new Date(),
            updatedAt: new Date(),
          })
          .where(eq(orders.id, id))
          .returning();

        // Release escrow balance to seller's available wallet + increment completed orders
        await tx
          .update(users)
          .set({
            walletBalance: sql`(${users.walletBalance}::numeric + ${subtotal})::numeric(12,2)`,
            escrowBalance: sql`GREATEST(0, (${users.escrowBalance}::numeric - ${subtotal}))::numeric(12,2)`,
            completedOrders: sql`${users.completedOrders} + 1`,
          })
          .where(eq(users.id, order.sellerId));

        await tx
          .update(users)
          .set({
            escrowBalance: sql`GREATEST(0, (${users.escrowBalance}::numeric - ${total}))::numeric(12,2)`,
            completedOrders: sql`${users.completedOrders} + 1`,
          })
          .where(eq(users.id, order.buyerId));

        await tx.insert(walletTransactions).values({
          id: `tx-${crypto.randomUUID()}`,
          userId: order.sellerId,
          type: "sale_release",
          amount: subtotal.toFixed(2),
          description: `Escrow Released · Order #${order.orderNumber} (${order.gameNameSnapshot})`,
          orderId: id,
        });

        await tx.insert(messages).values({
          id: `msg-${crypto.randomUUID()}`,
          orderId: id,
          senderId: user.id,
          isSystem: true,
          content: `Buyer confirmed delivery! $${subtotal.toFixed(2)} has been released from TradeShield™ Escrow to the seller. Thank you for trading safely on Eldora!`,
        });

        return { order: updated, status: 200 as const };
      }

      if (action === "dispute") {
        if (!isBuyer) {
          return { error: "Only the buyer can open a TradeShield™ dispute.", status: 403 as const };
        }
        if (order.status !== "delivered" && order.status !== "escrow_funded") {
          return { error: "Disputes can only be opened on active orders.", status: 400 as const };
        }
        const reason = (disputeReason ?? "").trim();
        if (reason.length < 8) {
          return {
            error: "Please describe the issue (at least 8 characters) for TradeShield™ support.",
            status: 400 as const,
          };
        }

        const [updated] = await tx
          .update(orders)
          .set({
            status: "disputed",
            disputeReason: reason,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, id))
          .returning();

        await tx.insert(messages).values({
          id: `msg-${crypto.randomUUID()}`,
          orderId: id,
          senderId: user.id,
          isSystem: true,
          content: `TradeShield™ Dispute Opened — Escrow funds are FROZEN pending specialist review (avg response: 15 min). Reason: "${reason}"`,
        });

        return { order: updated, status: 200 as const };
      }

      if (action === "cancel") {
        if (order.status !== "escrow_funded") {
          return {
            error: "Only undelivered orders in escrow can be cancelled.",
            status: 400 as const,
          };
        }

        const [updated] = await tx
          .update(orders)
          .set({
            status: "cancelled",
            updatedAt: new Date(),
          })
          .where(eq(orders.id, id))
          .returning();

        // Refund buyer to Eldora Wallet & restore stock
        await tx
          .update(users)
          .set({
            walletBalance: sql`(${users.walletBalance}::numeric + ${total})::numeric(12,2)`,
            escrowBalance: sql`GREATEST(0, (${users.escrowBalance}::numeric - ${total}))::numeric(12,2)`,
          })
          .where(eq(users.id, order.buyerId));

        await tx
          .update(users)
          .set({
            escrowBalance: sql`GREATEST(0, (${users.escrowBalance}::numeric - ${subtotal}))::numeric(12,2)`,
          })
          .where(eq(users.id, order.sellerId));

        await tx
          .update(listings)
          .set({
            stockQuantity: sql`${listings.stockQuantity} + ${order.quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(listings.id, order.listingId));

        await tx.insert(walletTransactions).values({
          id: `tx-${crypto.randomUUID()}`,
          userId: order.buyerId,
          type: "refund",
          amount: total.toFixed(2),
          description: `TradeShield™ Refund · Cancelled Order #${order.orderNumber}`,
          orderId: id,
        });

        await tx.insert(messages).values({
          id: `msg-${crypto.randomUUID()}`,
          orderId: id,
          senderId: user.id,
          isSystem: true,
          content: `Order #${order.orderNumber} was cancelled. Full refund of $${total.toFixed(2)} has been credited back to buyer's Eldora Wallet and stock restored.`,
        });

        return { order: updated, status: 200 as const };
      }

      return { error: "Unsupported action", status: 400 as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ order: result.order });
  } catch (err) {
    console.error("PATCH /api/orders/[id] error:", err);
    return NextResponse.json({ error: "Failed to update order status" }, { status: 500 });
  }
}
