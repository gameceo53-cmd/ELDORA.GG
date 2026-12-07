import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { messages, orders, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { asc, eq } from "drizzle-orm";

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
    const [order] = await db
      .select({ buyerId: orders.buyerId, sellerId: orders.sellerId })
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.buyerId !== user.id && order.sellerId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const rows = await db
      .select({
        id: messages.id,
        orderId: messages.orderId,
        senderId: messages.senderId,
        content: messages.content,
        isSystem: messages.isSystem,
        createdAt: messages.createdAt,
        senderUsername: users.username,
        senderAvatarColor: users.avatarColor,
      })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.orderId, id))
      .orderBy(asc(messages.createdAt));

    return NextResponse.json({ messages: rows });
  } catch (err) {
    console.error("GET messages error:", err);
    return NextResponse.json({ error: "Failed to load messages" }, { status: 500 });
  }
}

const sendMsgSchema = z.object({
  content: z.string().trim().min(1, "Message cannot be empty").max(1500),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const [order] = await db
      .select({ buyerId: orders.buyerId, sellerId: orders.sellerId })
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.buyerId !== user.id && order.sellerId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = sendMsgSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a message." }, { status: 400 });
    }

    const [created] = await db
      .insert(messages)
      .values({
        id: `msg-${crypto.randomUUID()}`,
        orderId: id,
        senderId: user.id,
        content: parsed.data.content,
        isSystem: false,
      })
      .returning();

    return NextResponse.json(
      {
        message: {
          ...created,
          senderUsername: user.username,
          senderAvatarColor: user.avatarColor,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST message error:", err);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
