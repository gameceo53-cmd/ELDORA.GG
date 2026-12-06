import {
  pgTable,
  text,
  boolean,
  integer,
  real,
  numeric,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("buyer"), // 'buyer' | 'seller' | 'admin'
  avatarColor: text("avatar_color").notNull().default("#ffc20a"),
  bio: text("bio"),
  isOnline: boolean("is_online").notNull().default(true),
  isVerifiedSeller: boolean("is_verified_seller").notNull().default(false),
  sellerLevel: integer("seller_level").notNull().default(1),
  sellerRating: real("seller_rating").notNull().default(100),
  completedOrders: integer("completed_orders").notNull().default(0),
  avgDeliveryMinutes: integer("avg_delivery_minutes").notNull().default(12),
  walletBalance: numeric("wallet_balance", { precision: 12, scale: 2 })
    .notNull()
    .default("250.00"),
  escrowBalance: numeric("escrow_balance", { precision: 12, scale: 2 })
    .notNull()
    .default("0.00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)]
);

export const games = pgTable("games", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  tagline: text("tagline").notNull().default(""),
  coverImage: text("cover_image").notNull(),
  accentColor: text("accent_color").notNull().default("#ffc20a"),
  isPopular: boolean("is_popular").notNull().default(false),
  isTrending: boolean("is_trending").notNull().default(false),
  currencyUnit: text("currency_unit").notNull().default("Gold"),
  servers: jsonb("servers").$type<string[]>().notNull().default(["Global"]),
  platforms: jsonb("platforms").$type<string[]>().notNull().default(["PC"]),
  supportedCategories: jsonb("supported_categories")
    .$type<string[]>()
    .notNull()
    .default(["currency", "accounts", "topups", "items", "boosting", "giftcards"]),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const listings = pgTable(
  "listings",
  {
    id: text("id").primaryKey(),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    sellerId: text("seller_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: text("category").notNull(), // 'currency' | 'accounts' | 'topups' | 'items' | 'boosting' | 'giftcards'
    title: text("title").notNull(),
    description: text("description").notNull(),
    price: numeric("price", { precision: 12, scale: 4 }).notNull(),
    originalPrice: numeric("original_price", { precision: 12, scale: 4 }),
    unitLabel: text("unit_label").notNull().default("Account"),
    stockQuantity: integer("stock_quantity").notNull().default(1),
    minQuantity: integer("min_quantity").notNull().default(1),
    deliveryTimeMinutes: integer("delivery_time_minutes").notNull().default(15),
    deliveryType: text("delivery_type").notNull().default("manual"), // 'instant' | 'manual'
    serverRegion: text("server_region").notNull().default("Global"),
    platform: text("platform").notNull().default("PC"),
    warrantyDays: integer("warranty_days").notNull().default(14),
    attributes: jsonb("attributes")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    thumbnailUrl: text("thumbnail_url"),
    isFeatured: boolean("is_featured").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    viewsCount: integer("views_count").notNull().default(0),
    soldCount: integer("sold_count").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("listings_game_cat_idx").on(table.gameId, table.category),
    index("listings_seller_idx").on(table.sellerId),
    index("listings_featured_idx").on(table.isFeatured, table.isActive),
  ]
);

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    listingId: text("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "restrict" }),
    buyerId: text("buyer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sellerId: text("seller_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    listingTitleSnapshot: text("listing_title_snapshot").notNull(),
    gameNameSnapshot: text("game_name_snapshot").notNull(),
    gameSlugSnapshot: text("game_slug_snapshot").notNull(),
    categorySnapshot: text("category_snapshot").notNull(),
    unitLabelSnapshot: text("unit_label_snapshot").notNull(),
    quantity: integer("quantity").notNull().default(1),
    unitPrice: numeric("unit_price", { precision: 12, scale: 4 }).notNull(),
    platformFee: numeric("platform_fee", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    totalPrice: numeric("total_price", { precision: 12, scale: 2 }).notNull(),
    paymentMethod: text("payment_method").notNull().default("wallet"),
    deliveryTarget: text("delivery_target").notNull(),
    deliveryProof: text("delivery_proof"),
    status: text("status").notNull().default("escrow_funded"), // 'escrow_funded' | 'delivered' | 'completed' | 'disputed' | 'cancelled'
    disputeReason: text("dispute_reason"),
    hasReview: boolean("has_review").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    deliveredAt: timestamp("delivered_at"),
    completedAt: timestamp("completed_at"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("orders_buyer_idx").on(table.buyerId),
    index("orders_seller_idx").on(table.sellerId),
  ]
);

export const messages = pgTable(
  "messages",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    isSystem: boolean("is_system").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("messages_order_idx").on(table.orderId)]
);

export const reviews = pgTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .unique()
      .references(() => orders.id, { onDelete: "cascade" }),
    sellerId: text("seller_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    buyerId: text("buyer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameName: text("game_name").notNull(),
    category: text("category").notNull(),
    rating: integer("rating").notNull(),
    isPositive: boolean("is_positive").notNull().default(true),
    comment: text("comment").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("reviews_seller_idx").on(table.sellerId)]
);

export const walletTransactions = pgTable(
  "wallet_transactions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // 'deposit' | 'purchase' | 'sale_release' | 'refund' | 'withdrawal'
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    description: text("description").notNull(),
    orderId: text("order_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("wallet_tx_user_idx").on(table.userId)]
);
