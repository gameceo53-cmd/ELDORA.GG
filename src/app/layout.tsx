import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";
import { getGamesWithStats } from "@/lib/queries";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { and, eq, inArray, or, sql } from "drizzle-orm";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Eldora — Buy & Sell In-Game Currency, Accounts, Items & Boosting",
  description:
    "The trusted player-to-player gaming marketplace protected by TradeShield™ Escrow. Instant delivery on OSRS Gold, Valorant Accounts, Robux, Fortnite, WoW, GTA 5, CS2 & more.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  let initialUser = null;
  let initialActiveOrders = 0;
  let initialGames: Awaited<ReturnType<typeof getGamesWithStats>> = [];

  try {
    const [u, g] = await Promise.all([getCurrentUser(), getGamesWithStats()]);
    initialUser = u
      ? {
          ...u,
          createdAt: u.createdAt.toISOString(),
        }
      : null;
    initialGames = g;

    if (u) {
      const cnt = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(orders)
        .where(
          and(
            or(eq(orders.buyerId, u.id), eq(orders.sellerId, u.id)),
            inArray(orders.status, ["escrow_funded", "delivered", "disputed"])
          )
        );
      initialActiveOrders = cnt[0]?.count ?? 0;
    }
  } catch {
    // Gracefully allow build/bootstrap before first schema push
  }

  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrains.variable} dark`}>
      <body className="min-h-screen bg-[#0f1014] font-sans text-[#f4f5f7] antialiased flex flex-col">
        <AppProvider
          initialUser={initialUser}
          initialActiveOrders={initialActiveOrders}
          initialGames={initialGames}
        >
          <Navbar />
          <main className="flex-1 min-w-0">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
