"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { WalletModal } from "@/components/WalletModal";
import {
  CATEGORIES,
  formatDeliveryEta,
  formatMoney,
  ORDER_STATUS_META,
  timeAgo,
} from "@/lib/constants";
import type { ListingCardData } from "@/lib/queries";
import {
  Store,
  Plus,
  Package,
  ShoppingBag,
  ShieldCheck,
  Wallet,
  ThumbsUp,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  ExternalLink,
  Zap,
  X,
  CheckCircle2,
  ArrowRight,
  MessageSquare,
} from "lucide-react";

type SellerOrder = {
  id: string;
  orderNumber: string;
  listingTitleSnapshot: string;
  gameNameSnapshot: string;
  unitLabelSnapshot: string;
  quantity: number;
  totalPrice: string;
  unitPrice: string;
  status: string;
  deliveryTarget: string;
  createdAt: string;
  buyer: { username: string } | null;
};

export default function SellerCenterPage() {
  const { user, games, currency, refreshUser, showToast } = useApp();

  const [tab, setTab] = useState<"listings" | "create" | "sales">("listings");
  const [myListings, setMyListings] = useState<ListingCardData[]>([]);
  const [mySales, setMySales] = useState<SellerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [walletOpen, setWalletOpen] = useState(false);

  // Create Listing Form State
  const defaultGame = games[0];
  const [gameId, setGameId] = useState(defaultGame?.id ?? "game-osrs");
  const [category, setCategory] = useState("accounts");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [unitLabel, setUnitLabel] = useState("Account");
  const [stockQuantity, setStockQuantity] = useState("1");
  const [minQuantity, setMinQuantity] = useState("1");
  const [deliveryType, setDeliveryType] = useState<"instant" | "manual">("instant");
  const [deliveryMinutes, setDeliveryMinutes] = useState("5");
  const [serverRegion, setServerRegion] = useState("Global");
  const [platform, setPlatform] = useState("PC");
  const [warrantyDays, setWarrantyDays] = useState("14");
  const [attrs, setAttrs] = useState<Array<{ key: string; value: string }>>([
    { key: "Access", value: "Full Email" },
    { key: "Rank", value: "" },
  ]);
  const [creating, setCreating] = useState(false);

  // Edit Listing Modal State
  const [editing, setEditing] = useState<ListingCardData | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");
  const [editEta, setEditEta] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const selectedGameObj = useMemo(
    () => games.find((g) => g.id === gameId) ?? games[0],
    [games, gameId]
  );

  function handleGameChange(newGameId: string) {
    setGameId(newGameId);
    const gObj = games.find((g) => g.id === newGameId);
    if (gObj) {
      setServerRegion(gObj.servers?.[0] ?? "Global");
      setPlatform(gObj.platforms?.[0] ?? "PC");
      if (category === "currency") {
        setUnitLabel(gObj.currencyUnit ?? "1M Gold");
      }
    }
  }

  function handleCategoryChange(newCat: string) {
    setCategory(newCat);
    if (newCat === "currency") {
      setUnitLabel(selectedGameObj?.currencyUnit ?? "1M Gold");
    } else if (newCat === "accounts") {
      setUnitLabel("Account");
    } else if (newCat === "topups") {
      setUnitLabel("Pack");
    } else if (newCat === "items") {
      setUnitLabel("Item");
    } else if (newCat === "boosting") {
      setUnitLabel("Boost");
    } else if (newCat === "giftcards") {
      setUnitLabel("Code");
    }
  }

  const loadSellerData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const [lRes, oRes] = await Promise.all([
        fetch("/api/listings?mine=true", { cache: "no-store" }),
        fetch("/api/orders?role=seller", { cache: "no-store" }),
      ]);
      if (lRes.ok) {
        const lj = await lRes.json();
        setMyListings(lj.listings ?? []);
      }
      if (oRes.ok) {
        const oj = await oRes.json();
        setMySales(oj.orders ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSellerData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSellerData]);

  async function handleCreateListing(e: React.FormEvent) {
    e.preventDefault();
    const attrRecord: Record<string, string> = {};
    for (const pair of attrs) {
      if (pair.key.trim() && pair.value.trim()) {
        attrRecord[pair.key.trim()] = pair.value.trim();
      }
    }

    setCreating(true);
    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId,
          category,
          title,
          description,
          price: parseFloat(price),
          originalPrice: originalPrice ? parseFloat(originalPrice) : null,
          unitLabel,
          stockQuantity: parseInt(stockQuantity, 10) || 1,
          minQuantity: parseInt(minQuantity, 10) || 1,
          deliveryType,
          deliveryTimeMinutes: parseInt(deliveryMinutes, 10) || 5,
          serverRegion,
          platform,
          warrantyDays: parseInt(warrantyDays, 10) || 14,
          attributes: attrRecord,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error ?? "Failed to create listing", "error");
        return;
      }

      showToast("Listing published live on Eldora Marketplace!", "success");
      setTitle("");
      setDescription("");
      setPrice("");
      setOriginalPrice("");
      setStockQuantity("1");
      setMinQuantity("1");
      await Promise.all([loadSellerData(), refreshUser()]);
      setTab("listings");
    } catch {
      showToast("Network error publishing listing", "error");
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(item: ListingCardData) {
    const res = await fetch(`/api/listings/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.ok) {
      showToast(
        item.isActive ? "Listing paused." : "Listing reactivated!",
        "info"
      );
      loadSellerData();
    } else {
      showToast("Could not update listing status.", "error");
    }
  }

  async function deleteListing(item: ListingCardData) {
    if (!confirm(`Delete or archive "${item.title}"?`)) return;
    const res = await fetch(`/api/listings/${item.id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      showToast(
        json.message ?? "Listing permanently deleted.",
        "info"
      );
      loadSellerData();
    } else {
      showToast(json.error ?? "Failed to delete listing.", "error");
    }
  }

  function openEdit(item: ListingCardData) {
    setEditing(item);
    setEditTitle(item.title);
    setEditPrice(String(parseFloat(item.price)));
    setEditStock(String(item.stockQuantity));
    setEditEta(String(item.deliveryTimeMinutes));
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/listings/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          price: parseFloat(editPrice),
          stockQuantity: parseInt(editStock, 10),
          deliveryTimeMinutes: parseInt(editEta, 10),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error ?? "Update failed", "error");
        return;
      }
      showToast("Listing updated!", "success");
      setEditing(null);
      loadSellerData();
    } finally {
      setSavingEdit(false);
    }
  }

  // Unauthenticated Seller Onboarding View
  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="rounded-3xl bg-gradient-to-br from-[#241d0b] via-[#161821] to-[#121c18] border border-[#ffc20a]/35 p-8 sm:p-12 text-center space-y-6">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ffc20a]/15 border border-[#ffc20a]/35 text-[#ffc20a] text-xs font-extrabold uppercase tracking-wider">
            <Store className="w-4 h-4" />
            Eldora Seller Center
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Start selling to millions of gamers.
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto">
            Publish OSRS gold, Valorant accounts, Robux, CS2 skins, boosting, or gift cards
            in seconds. 100% protected from fraudulent chargebacks by TradeShield™.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/login?next=/sell"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-sm font-extrabold transition gold-glow"
            >
              Sign In / Demo Seller
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/register?next=/sell"
              className="px-6 py-3.5 rounded-xl bg-[#191b23] hover:bg-[#222532] border border-[#2c3142] text-white text-sm font-bold transition"
            >
              Create Seller Account
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: "Zero Listing Fees",
              desc: "List unlimited items, currency, and accounts for free. Only pay a small success fee when an order completes.",
            },
            {
              title: "Chargeback Shield",
              desc: "Once a buyer confirms delivery or TradeShield verifies your proof, your earnings are guaranteed.",
            },
            {
              title: "Instant Payouts",
              desc: "Withdraw available wallet earnings anytime via Bank ACH/SEPA, Crypto USDT, or Visa Direct.",
            },
          ].map((b) => (
            <div
              key={b.title}
              className="rounded-2xl bg-[#161821] border border-[#262a37] p-5 space-y-2"
            >
              <CheckCircle2 className="w-5 h-5 text-[#00c853]" />
              <h2 className="text-base font-extrabold text-white">{b.title}</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">{b.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const activeListingsCount = myListings.filter(
    (l) => l.isActive && l.stockQuantity > 0
  ).length;
  const pendingSalesCount = mySales.filter(
    (s) => s.status === "escrow_funded" || s.status === "delivered"
  ).length;

  return (
    <>
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-8 space-y-7">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#ffc20a] mb-1">
              <Store className="w-3.5 h-3.5" />
              Seller Dashboard · @{user.username}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Manage Storefront & Listings
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/sellers/${encodeURIComponent(user.username)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#161821] border border-[#2a2e3d] hover:border-zinc-500 text-xs font-bold text-zinc-200 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Store
            </Link>
            <button
              type="button"
              onClick={() => setWalletOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#161821] border border-[#2a2e3d] hover:border-[#ffc20a]/50 text-xs font-bold text-white transition cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-[#ffc20a]" />
              Withdraw / Wallet
            </button>
            <button
              type="button"
              onClick={() => setTab("create")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-xs font-extrabold transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Listing
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl bg-[#161821] border border-[#262a37] p-4 space-y-1">
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-[#ffc20a]" />
              Available Earnings
            </p>
            <p className="text-2xl font-extrabold text-[#ffc20a] tabular-nums">
              {formatMoney(user.walletBalance, currency)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#161821] border border-[#262a37] p-4 space-y-1">
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
              Pending Escrow
            </p>
            <p className="text-2xl font-extrabold text-white tabular-nums">
              {formatMoney(user.escrowBalance, currency)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#161821] border border-[#262a37] p-4 space-y-1">
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-purple-400" />
              Active Listings
            </p>
            <p className="text-2xl font-extrabold text-white tabular-nums">
              {activeListingsCount}{" "}
              <span className="text-xs font-normal text-zinc-500">
                / {myListings.length} total
              </span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#161821] border border-[#262a37] p-4 space-y-1">
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <ThumbsUp className="w-3.5 h-3.5 text-[#00c853]" />
              Seller Rating
            </p>
            <p className="text-2xl font-extrabold text-[#00c853] tabular-nums">
              {user.sellerRating.toFixed(1)}%{" "}
              <span className="text-xs font-normal text-zinc-500">
                ({user.completedOrders.toLocaleString()})
              </span>
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-[#232735] pb-3 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setTab("listings")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${
              tab === "listings"
                ? "bg-[#ffc20a] text-[#0f1014]"
                : "bg-[#161821] text-zinc-300 border border-[#262a37] hover:text-white"
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            My Listings ({myListings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("create")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${
              tab === "create"
                ? "bg-[#ffc20a] text-[#0f1014]"
                : "bg-[#161821] text-zinc-300 border border-[#262a37] hover:text-white"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            Create New Listing
          </button>
          <button
            type="button"
            onClick={() => setTab("sales")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${
              tab === "sales"
                ? "bg-[#ffc20a] text-[#0f1014]"
                : "bg-[#161821] text-zinc-300 border border-[#262a37] hover:text-white"
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Incoming Sales ({mySales.length})
            {pendingSalesCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold">
                {pendingSalesCount}
              </span>
            )}
          </button>
        </div>

        {/* TAB 1: MY LISTINGS */}
        {tab === "listings" && (
          <div className="space-y-3">
            {loading ? (
              <div className="py-14 flex items-center justify-center gap-2 text-zinc-400 text-sm">
                <Loader2 className="w-5 h-5 animate-spin text-[#ffc20a]" />
                Loading your offers...
              </div>
            ) : myListings.length === 0 ? (
              <div className="rounded-3xl bg-[#161821] border border-[#262a37] p-12 text-center space-y-4">
                <Package className="w-10 h-10 text-zinc-500 mx-auto" />
                <div className="space-y-1">
                  <h2 className="text-lg font-extrabold text-white">
                    No active listings yet
                  </h2>
                  <p className="text-sm text-zinc-400">
                    Create your first gaming offer in under a minute and appear live across Eldora.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("create")}
                  className="px-6 py-2.5 rounded-xl bg-[#ffc20a] text-[#0f1014] text-xs font-extrabold cursor-pointer"
                >
                  + Publish First Listing
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#262a37] bg-[#161821] overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="border-b border-[#232735] bg-[#12141b] text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      <th className="px-4 py-3">Offer</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Delivery</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#222634] text-xs">
                    {myListings.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#1c1f2b]/70 transition"
                      >
                        <td className="px-4 py-3.5 max-w-md">
                          <div className="flex items-center gap-3">
                            <img
                              src={item.gameCoverImage}
                              alt={item.gameName}
                              className="w-10 h-10 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <Link
                                href={`/offers/${item.id}`}
                                className="font-bold text-white hover:text-[#ffc20a] transition line-clamp-1"
                              >
                                {item.title}
                              </Link>
                              <p className="text-[11px] text-zinc-400 capitalize">
                                {item.gameShortName} · {item.category} · {item.serverRegion} ·{" "}
                                {item.soldCount} sold
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-extrabold text-[#ffc20a] tabular-nums whitespace-nowrap">
                          {formatMoney(item.price, currency, {
                            unitMode: item.category === "currency",
                          })}
                          <span className="block text-[10px] font-normal text-zinc-500">
                            / {item.unitLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-white tabular-nums whitespace-nowrap">
                          {item.stockQuantity.toLocaleString()}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-zinc-300">
                          {item.deliveryType === "instant" ? (
                            <span className="inline-flex items-center gap-1 text-[#ffc20a] font-bold">
                              <Zap className="w-3 h-3 fill-current" />
                              Instant
                            </span>
                          ) : (
                            formatDeliveryEta(
                              item.deliveryTimeMinutes,
                              item.deliveryType
                            )
                          )}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {item.isActive && item.stockQuantity > 0 ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[#00c853] text-[10px] font-extrabold">
                              Live
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-zinc-700/40 border border-zinc-600 text-zinc-300 text-[10px] font-extrabold">
                              {item.stockQuantity <= 0 ? "Sold Out" : "Paused"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              className="p-2 rounded-lg bg-[#101218] border border-[#2a2e3d] hover:border-[#ffc20a] text-zinc-300 hover:text-[#ffc20a] transition cursor-pointer"
                              title="Edit price & stock"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleActive(item)}
                              className="p-2 rounded-lg bg-[#101218] border border-[#2a2e3d] hover:border-zinc-400 text-zinc-300 hover:text-white transition cursor-pointer"
                              title={item.isActive ? "Pause listing" : "Activate listing"}
                            >
                              {item.isActive ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteListing(item)}
                              className="p-2 rounded-lg bg-[#101218] border border-[#2a2e3d] hover:border-rose-500/50 text-zinc-400 hover:text-rose-400 transition cursor-pointer"
                              title="Delete listing"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CREATE NEW LISTING */}
        {tab === "create" && (
          <form
            onSubmit={handleCreateListing}
            className="max-w-3xl rounded-3xl bg-[#161821] border border-[#262a37] p-6 sm:p-8 space-y-6"
          >
            <div>
              <h2 className="text-xl font-extrabold text-white">
                Publish a New Marketplace Offer
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Your offer goes live immediately and is backed by TradeShield™ Escrow.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Game Title
                </label>
                <select
                  value={gameId}
                  onChange={(e) => handleGameChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white focus:outline-none"
                >
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                Offer Headline <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                minLength={6}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. [NA] Radiant Peak · 95 Skins · Reaver Karambit · Full Email Access"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Price (USD) <span className="text-rose-400">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0.01"
                  max="50000"
                  step="any"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="24.99"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white tabular-nums focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Compare Price
                </label>
                <input
                  type="number"
                  min="0.01"
                  max="50000"
                  step="any"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white tabular-nums focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Unit Label
                </label>
                <input
                  type="text"
                  required
                  value={unitLabel}
                  onChange={(e) => setUnitLabel(e.target.value)}
                  placeholder="Account / 1M GP"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Stock Qty
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={100000}
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white tabular-nums focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Min Order Qty
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={minQuantity}
                  onChange={(e) => setMinQuantity(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white tabular-nums focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Server / Region
                </label>
                <select
                  value={serverRegion}
                  onChange={(e) => setServerRegion(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white focus:outline-none"
                >
                  {(selectedGameObj?.servers ?? ["Global"]).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Platform
                </label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white focus:outline-none"
                >
                  {(selectedGameObj?.platforms ?? ["PC"]).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Warranty
                </label>
                <select
                  value={warrantyDays}
                  onChange={(e) => setWarrantyDays(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white focus:outline-none"
                >
                  <option value="14">14 Days</option>
                  <option value="30">30 Days</option>
                  <option value="60">60 Days</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Delivery Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryType("instant");
                      setDeliveryMinutes("2");
                    }}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      deliveryType === "instant"
                        ? "bg-[#ffc20a]/15 border-[#ffc20a] text-[#ffc20a]"
                        : "bg-[#101218] border-[#2a2e3d] text-zinc-400"
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Instant Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryType("manual");
                      setDeliveryMinutes("15");
                    }}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                      deliveryType === "manual"
                        ? "bg-[#ffc20a]/15 border-[#ffc20a] text-[#ffc20a]"
                        : "bg-[#101218] border-[#2a2e3d] text-zinc-400"
                    }`}
                  >
                    Manual Trade
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Guaranteed Delivery Time (Minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={deliveryMinutes}
                  onChange={(e) => setDeliveryMinutes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white tabular-nums focus:outline-none"
                />
              </div>
            </div>

            {/* Highlight Spec Tags */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-zinc-300">
                  Highlight Spec Chips (optional)
                </label>
                {attrs.length < 6 && (
                  <button
                    type="button"
                    onClick={() =>
                      setAttrs((prev) => [...prev, { key: "", value: "" }])
                    }
                    className="text-[11px] font-bold text-[#ffc20a] hover:underline cursor-pointer"
                  >
                    + Add spec
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {attrs.map((pair, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={pair.key}
                      onChange={(e) => {
                        const next = [...attrs];
                        next[idx] = { ...next[idx], key: e.target.value };
                        setAttrs(next);
                      }}
                      placeholder="Label (e.g. Skins)"
                      className="w-1/3 px-3 py-2 rounded-xl bg-[#101218] border border-[#2a2e3d] text-xs text-white focus:outline-none focus:border-[#ffc20a]"
                    />
                    <input
                      type="text"
                      value={pair.value}
                      onChange={(e) => {
                        const next = [...attrs];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setAttrs(next);
                      }}
                      placeholder="Value (e.g. 95 Premium)"
                      className="flex-1 px-3 py-2 rounded-xl bg-[#101218] border border-[#2a2e3d] text-xs text-white focus:outline-none focus:border-[#ffc20a]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAttrs((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-2 text-zinc-500 hover:text-rose-400 cursor-pointer"
                      aria-label="Remove spec"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                Detailed Description <span className="text-rose-400">*</span>
              </label>
              <textarea
                required
                minLength={15}
                maxLength={3000}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include full account/item specs, delivery method instructions, and warranty guarantees..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#232735]">
              <button
                type="button"
                onClick={() => setTab("listings")}
                className="px-5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-7 py-3 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-sm font-extrabold transition flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                Publish Live Listing
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: INCOMING SALES */}
        {tab === "sales" && (
          <div className="space-y-3">
            {mySales.length === 0 ? (
              <div className="rounded-3xl bg-[#161821] border border-[#262a37] p-12 text-center text-sm text-zinc-400">
                No incoming sales yet. Once a buyer funds escrow on your offer, it appears here immediately.
              </div>
            ) : (
              mySales.map((s) => {
                const st =
                  ORDER_STATUS_META[s.status] ?? ORDER_STATUS_META.escrow_funded;
                const payout = parseFloat(s.unitPrice) * s.quantity;
                return (
                  <Link
                    key={s.id}
                    href={`/orders/${s.id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#161821] border border-[#262a37] hover:border-[#ffc20a]/60 p-4 sm:p-5 transition"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-[#ffc20a]">
                          #{s.orderNumber}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${st.colorClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                          {st.label}
                        </span>
                        <span className="text-xs text-zinc-500">
                          {timeAgo(s.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-white truncate">
                        {s.listingTitleSnapshot}
                      </p>
                      <p className="text-xs text-zinc-400">
                        Buyer: <strong className="text-zinc-200">{s.buyer?.username}</strong> ·{" "}
                        {s.quantity.toLocaleString()} × {s.unitLabelSnapshot} · Target:{" "}
                        <span className="text-zinc-200">{s.deliveryTarget}</span>
                      </p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="text-left sm:text-right tabular-nums">
                        <p className="text-[10px] uppercase font-bold text-zinc-400">
                          Seller Payout
                        </p>
                        <p className="text-base font-extrabold text-[#00c853]">
                          {formatMoney(payout, currency)}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#ffc20a] text-[#0f1014] text-xs font-extrabold">
                        <MessageSquare className="w-3.5 h-3.5" />
                        {s.status === "escrow_funded" ? "Deliver Now" : "View Room"}
                      </span>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Edit Listing Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={saveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#161821] border border-[#2a2e3d] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">Edit Listing</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">
                Title
              </label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#101218] border border-[#2a2e3d] text-sm text-white focus:outline-none focus:border-[#ffc20a]"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  Price ($)
                </label>
                <input
                  type="number"
                  required
                  step="any"
                  min="0.01"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#101218] border border-[#2a2e3d] text-sm text-white tabular-nums focus:outline-none focus:border-[#ffc20a]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  Stock
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editStock}
                  onChange={(e) => setEditStock(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#101218] border border-[#2a2e3d] text-sm text-white tabular-nums focus:outline-none focus:border-[#ffc20a]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  ETA (min)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editEta}
                  onChange={(e) => setEditEta(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#101218] border border-[#2a2e3d] text-sm text-white tabular-nums focus:outline-none focus:border-[#ffc20a]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl bg-[#101218] border border-[#2a2e3d] text-xs font-bold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-xl bg-[#ffc20a] text-[#0f1014] text-xs font-extrabold flex items-center gap-1.5"
              >
                {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      <WalletModal open={walletOpen} onClose={() => setWalletOpen(false)} />
    </>
  );
}
