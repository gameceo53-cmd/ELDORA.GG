"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { SellerAvatar } from "@/components/TrustStars";
import { WalletModal } from "@/components/WalletModal";
import {
  formatMoney,
  ORDER_STATUS_META,
  timeAgo,
} from "@/lib/constants";
import {
  ShoppingBag,
  ShieldCheck,
  Wallet,
  MessageSquare,
  ArrowRight,
  Store,
  Loader2,
  Plus,
  Lock,
} from "lucide-react";

type OrderListItem = {
  id: string;
  orderNumber: string;
  listingTitleSnapshot: string;
  gameNameSnapshot: string;
  gameSlugSnapshot: string;
  categorySnapshot: string;
  unitLabelSnapshot: string;
  quantity: number;
  totalPrice: string;
  status: string;
  myRole: "buyer" | "seller";
  gameCoverImage: string;
  hasReview: boolean;
  createdAt: string;
  buyer: { id: string; username: string; avatarColor: string; isOnline: boolean } | null;
  seller: { id: string; username: string; avatarColor: string; isOnline: boolean } | null;
};

export default function OrdersPage() {
  const { user, currency } = useApp();
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleTab, setRoleTab] = useState<"all" | "buyer" | "seller">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [walletOpen, setWalletOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!user) {
        if (mounted) setLoading(false);
        return;
      }
      try {
        const res = await fetch("/api/orders", { cache: "no-store" });
        const data = res.ok ? await res.json() : { orders: [] };
        if (mounted) setOrders(data.orders ?? []);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [user]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (roleTab !== "all" && o.myRole !== roleTab) return false;
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      return true;
    });
  }, [orders, roleTab, statusFilter]);

  const buyCount = orders.filter((o) => o.myRole === "buyer").length;
  const sellCount = orders.filter((o) => o.myRole === "seller").length;

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
        <span className="w-16 h-16 mx-auto rounded-2xl bg-[#ffc20a]/12 text-[#ffc20a] flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </span>
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-white">
            Sign in to view your Escrow Orders
          </h1>
          <p className="text-sm text-zinc-400">
            Track live TradeShield™ deliveries, inspect account credentials, and chat directly with sellers.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/login?next=/orders"
            className="px-6 py-3 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-sm font-extrabold transition"
          >
            Log in / Try Demo
          </Link>
          <Link
            href="/browse"
            className="px-5 py-3 rounded-xl bg-[#191b23] border border-[#2a2e3d] text-white text-sm font-bold hover:border-zinc-500 transition"
          >
            Browse Offers
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 space-y-6">
        {/* Header + Wallet Card */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#00c853] mb-1">
              <ShieldCheck className="w-4 h-4" />
              TradeShield™ Escrow Vault
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Orders & Live Trades
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Click any order to open its encrypted Order Room, delivery vault, and live chat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#161821] border border-[#262a37] p-4">
            <div className="pr-4 border-r border-[#262a37]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                <Wallet className="w-3 h-3 text-[#ffc20a]" />
                Wallet Balance
              </p>
              <p className="text-xl font-extrabold text-[#ffc20a] tabular-nums mt-0.5">
                {formatMoney(user.walletBalance, currency)}
              </p>
            </div>
            <div className="pr-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Locked Escrow
              </p>
              <p className="text-xl font-extrabold text-white tabular-nums mt-0.5">
                {formatMoney(user.escrowBalance, currency)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setWalletOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-xs font-extrabold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Top Up
            </button>
          </div>
        </div>

        {/* Role & Status Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#232735]">
          <div className="flex items-center gap-1.5">
            {[
              { id: "all", label: `All Orders (${orders.length})` },
              { id: "buyer", label: `Purchased (${buyCount})` },
              { id: "seller", label: `Sold (${sellCount})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRoleTab(t.id as "all" | "buyer" | "seller")}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  roleTab === t.id
                    ? "bg-[#ffc20a] text-[#0f1014]"
                    : "bg-[#161821] text-zinc-300 border border-[#262a37] hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { key: "all", label: "All" },
              { key: "escrow_funded", label: "In Escrow" },
              { key: "delivered", label: "Delivered" },
              { key: "completed", label: "Completed" },
              { key: "disputed", label: "Disputed" },
            ].map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStatusFilter(s.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                  statusFilter === s.key
                    ? "bg-[#232735] border-[#ffc20a]/50 text-[#ffc20a]"
                    : "bg-transparent border-[#262a37] text-zinc-400 hover:text-white"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Order List */}
        {loading ? (
          <div className="py-16 flex flex-col items-center gap-3 text-zinc-400 text-sm">
            <Loader2 className="w-6 h-6 animate-spin text-[#ffc20a]" />
            Loading your orders...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl bg-[#161821] border border-[#262a37] p-12 text-center space-y-4">
            <span className="w-14 h-14 mx-auto rounded-2xl bg-[#1f222e] text-zinc-400 flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-white">No orders found</h2>
              <p className="text-sm text-zinc-400">
                When you purchase or sell an offer on Eldora, your live escrow order room appears here.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Link
                href="/browse"
                className="px-5 py-2.5 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-xs font-extrabold transition"
              >
                Browse Marketplace
              </Link>
              <Link
                href="/sell"
                className="px-5 py-2.5 rounded-xl bg-[#1f222e] border border-[#2f3446] text-white text-xs font-bold transition"
              >
                Seller Center
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((o) => {
              const st =
                ORDER_STATUS_META[o.status] ?? ORDER_STATUS_META.escrow_funded;
              const counterpart = o.myRole === "buyer" ? o.seller : o.buyer;

              return (
                <Link
                  key={o.id}
                  href={`/orders/${o.id}`}
                  className="group block rounded-2xl bg-[#161821] border border-[#262a37] hover:border-[#ffc20a]/60 hover:bg-[#1b1e29] p-4 sm:p-5 transition-all"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <img
                        src={o.gameCoverImage}
                        alt={o.gameNameSnapshot}
                        className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/10"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="font-mono text-xs font-bold text-[#ffc20a]">
                            #{o.orderNumber}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${st.colorClass}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                            {st.label}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#101218] border border-[#262a37] text-[10px] font-bold text-zinc-300 uppercase">
                            {o.myRole === "buyer" ? (
                              <>
                                <ShoppingBag className="w-2.5 h-2.5 text-sky-400" />
                                Buying
                              </>
                            ) : (
                              <>
                                <Store className="w-2.5 h-2.5 text-[#ffc20a]" />
                                Selling
                              </>
                            )}
                          </span>
                        </div>

                        <h2 className="text-sm sm:text-base font-bold text-white group-hover:text-[#ffc20a] transition truncate">
                          {o.listingTitleSnapshot}
                        </h2>

                        <div className="flex items-center flex-wrap gap-3 text-xs text-zinc-400">
                          <span>
                            {o.gameNameSnapshot} · {o.quantity.toLocaleString()} ×{" "}
                            {o.unitLabelSnapshot}
                          </span>
                          {counterpart && (
                            <span className="inline-flex items-center gap-1.5">
                              <span>·</span>
                              <SellerAvatar
                                username={counterpart.username}
                                color={counterpart.avatarColor}
                                isOnline={counterpart.isOnline}
                                size="xs"
                              />
                              <span className="text-zinc-200 font-semibold">
                                {counterpart.username}
                              </span>
                            </span>
                          )}
                          <span>· {timeAgo(o.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-5 pt-3 md:pt-0 border-t md:border-t-0 border-[#232735] shrink-0">
                      <div className="text-left md:text-right tabular-nums">
                        <p className="text-lg font-extrabold text-white">
                          {formatMoney(o.totalPrice, currency)}
                        </p>
                        {o.status === "completed" &&
                          o.myRole === "buyer" &&
                          !o.hasReview && (
                            <span className="text-[10px] font-bold text-[#ffc20a]">
                              Leave a review ★
                            </span>
                          )}
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#222634] group-hover:bg-[#ffc20a] text-white group-hover:text-[#0f1014] text-xs font-extrabold transition">
                        <MessageSquare className="w-3.5 h-3.5" />
                        Open Room
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <WalletModal open={walletOpen} onClose={() => setWalletOpen(false)} />
    </>
  );
}
