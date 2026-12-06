"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  calculatePlatformFee,
  formatDeliveryEta,
  formatMoney,
  getCategoryMeta,
  timeAgo,
} from "@/lib/constants";
import type { ListingCardData } from "@/lib/queries";
import { useApp } from "./AppProvider";
import { SellerAvatar, TrustStars, VerifiedBadge } from "./TrustStars";
import { OfferCard } from "./OfferCard";
import { WalletModal } from "./WalletModal";
import {
  ChevronRight,
  ShieldCheck,
  Zap,
  Clock,
  Lock,
  ThumbsUp,
  Eye,
  CheckCircle2,
  Wallet,
  CreditCard,
  Smartphone,
  Coins,
  Minus,
  Plus,
  Loader2,
  AlertTriangle,
  Store,
  Award,
} from "lucide-react";

type OfferDetailProps = {
  offer: {
    id: string;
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
    isActive: boolean;
    soldCount: number;
    viewsCount: number;
    createdAt: string;
  };
  game: {
    id: string;
    slug: string;
    name: string;
    shortName: string;
    coverImage: string;
    accentColor: string;
  };
  seller: {
    id: string;
    username: string;
    avatarColor: string;
    bio: string | null;
    isOnline: boolean;
    isVerifiedSeller: boolean;
    sellerLevel: number;
    sellerRating: number;
    completedOrders: number;
    avgDeliveryMinutes: number;
    createdAt: string;
  };
  reviews: Array<{
    id: string;
    gameName: string;
    category: string;
    rating: number;
    comment: string;
    createdAt: string;
    buyerUsername: string;
    buyerAvatarColor: string;
  }>;
  similarOffers: ListingCardData[];
  initialQty?: number;
};

const PAYMENT_OPTIONS = [
  {
    id: "wallet",
    label: "Eldora Wallet",
    sub: "Instant · 0% extra fee",
    icon: Wallet,
  },
  {
    id: "card",
    label: "Credit / Debit Card",
    sub: "Visa · Mastercard",
    icon: CreditCard,
  },
  {
    id: "apple_pay",
    label: "Apple Pay / GPay",
    sub: "1-tap express checkout",
    icon: Smartphone,
  },
  {
    id: "crypto",
    label: "Crypto (USDT / BTC)",
    sub: "Zero chargebacks",
    icon: Coins,
  },
] as const;

export function OfferDetailClient({
  offer,
  game,
  seller,
  reviews,
  similarOffers,
  initialQty,
}: OfferDetailProps) {
  const router = useRouter();
  const { user, currency, refreshUser, showToast } = useApp();

  const isStackable = offer.stockQuantity > 1;
  const clampedInitQty = Math.min(
    Math.max(1, offer.stockQuantity),
    Math.max(offer.minQuantity, initialQty ?? offer.minQuantity)
  );

  const [quantity, setQuantity] = useState(clampedInitQty);
  const [deliveryTarget, setDeliveryTarget] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "wallet" | "card" | "apple_pay" | "crypto"
  >("wallet");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);

  const catMeta = getCategoryMeta(offer.category);
  const unitPrice = parseFloat(offer.price);
  const origPrice = offer.originalPrice ? parseFloat(offer.originalPrice) : null;
  const discountPct =
    origPrice && origPrice > unitPrice
      ? Math.round(((origPrice - unitPrice) / origPrice) * 100)
      : null;

  const subtotal = Math.round(unitPrice * quantity * 100) / 100;
  const platformFee = calculatePlatformFee(subtotal);
  const total = Math.round((subtotal + platformFee) * 100) / 100;

  const isOwnListing = user?.id === seller.id;
  const isOutOfStock = !offer.isActive || offer.stockQuantity <= 0;
  const walletBal = user ? parseFloat(user.walletBalance) : 0;
  const walletTooLow = user && paymentMethod === "wallet" && walletBal < total;

  const targetPlaceholder =
    offer.category === "currency" || offer.category === "items"
      ? `Your ${game.shortName} Character Name / Username (e.g. NovaKnight99)`
      : offer.category === "topups"
        ? `Your ${game.shortName} UID / Riot ID or Email`
        : offer.category === "boosting"
          ? `Your ${game.shortName} Tag & Preferred Time`
          : "Your email for delivery notification (e.g. gamer@email.com)";

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      showToast("Please sign in to checkout safely with TradeShield™.", "info");
      router.push(`/login?next=${encodeURIComponent(`/offers/${offer.id}?qty=${quantity}`)}`);
      return;
    }

    if (isOwnListing) {
      setErrorMsg("You cannot purchase your own listing.");
      return;
    }

    if (deliveryTarget.trim().length < 2) {
      setErrorMsg("Please enter your in-game name, UID, or delivery email.");
      return;
    }

    if (walletTooLow) {
      setErrorMsg("Insufficient wallet balance. Top up your wallet or select Card / Crypto.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: offer.id,
          quantity,
          deliveryTarget: deliveryTarget.trim(),
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Checkout failed. Please try again.");
        return;
      }

      await refreshUser();
      showToast(
        `Order #${data.order.orderNumber} funded in TradeShield™ Escrow!`,
        "success"
      );
      router.push(`/orders/${data.order.id}`);
    } catch {
      setErrorMsg("Network error while creating escrow order.");
    } finally {
      setSubmitting(false);
    }
  }

  const attrEntries = Object.entries(offer.attributes ?? {});
  const stepAmount = offer.minQuantity >= 20 ? 10 : 1;

  return (
    <>
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 space-y-12">
        {/* Breadcrumbs */}
        <nav className="flex items-center flex-wrap gap-1.5 text-xs text-zinc-400">
          <Link href="/" className="hover:text-white transition">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
          <Link
            href={`/games/${game.slug}/${offer.category}`}
            className="hover:text-white transition"
          >
            {game.name}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
          <Link
            href={`/games/${game.slug}/${offer.category}`}
            className="hover:text-white transition"
          >
            {catMeta.label}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
          <span className="text-zinc-200 font-semibold truncate max-w-[260px] sm:max-w-md">
            {offer.title}
          </span>
        </nav>

        {/* Main 2-Column Checkout Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 8 COLS: Artwork, Specs, Description, Seller Profile, Reviews */}
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* Hero Cover Card */}
            <div className="rounded-3xl bg-[#161821] border border-[#262a37] overflow-hidden shadow-xl">
              <div className="relative h-56 sm:h-72 w-full bg-[#101218]">
                <img
                  src={offer.thumbnailUrl || game.coverImage}
                  alt={offer.title}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#161821] via-[#161821]/30 to-black/25" />

                <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#0f1014]/85 backdrop-blur-md border border-white/15 text-xs font-extrabold text-white">
                      {game.name} · {catMeta.label}
                    </span>
                    {offer.deliveryType === "instant" ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#ffc20a] text-[#0f1014] text-xs font-extrabold">
                        <Zap className="w-3.5 h-3.5 fill-current" />
                        Instant Delivery
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0f1014]/85 border border-white/15 text-zinc-100 text-xs font-bold">
                        <Clock className="w-3.5 h-3.5 text-[#ffc20a]" />
                        ~{formatDeliveryEta(offer.deliveryTimeMinutes, offer.deliveryType)}
                      </span>
                    )}
                  </div>
                  {discountPct && discountPct >= 5 && (
                    <span className="px-3 py-1 rounded-full bg-[#ff4757] text-white text-xs font-extrabold shadow">
                      SAVE {discountPct}%
                    </span>
                  )}
                </div>

                <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-zinc-300">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 font-bold backdrop-blur-sm">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#00c853]" />
                    {offer.warrantyDays}-Day Free TradeShield™ Insurance
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-3 text-zinc-300 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5 text-zinc-400" />
                      {offer.viewsCount.toLocaleString()} views
                    </span>
                    <span>·</span>
                    <span>{offer.soldCount.toLocaleString()} sold</span>
                  </span>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-snug">
                    {offer.title}
                  </h1>
                  <p className="text-xs text-zinc-400 mt-2">
                    Offer ID: <span className="font-mono text-zinc-300">{offer.id}</span> · Listed{" "}
                    {timeAgo(offer.createdAt)}
                  </p>
                </div>

                {/* Spec Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-[#101218] border border-[#242836] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Server / Region
                    </p>
                    <p className="text-sm font-bold text-white mt-0.5">
                      {offer.serverRegion}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#101218] border border-[#242836] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Platform
                    </p>
                    <p className="text-sm font-bold text-white mt-0.5">
                      {offer.platform}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#101218] border border-[#242836] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Delivery Speed
                    </p>
                    <p className="text-sm font-bold text-[#ffc20a] mt-0.5">
                      {formatDeliveryEta(offer.deliveryTimeMinutes, offer.deliveryType)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#101218] border border-[#242836] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Available Stock
                    </p>
                    <p className="text-sm font-bold text-[#00c853] tabular-nums mt-0.5">
                      {offer.stockQuantity.toLocaleString()} × {offer.unitLabel}
                    </p>
                  </div>

                  {attrEntries.map(([key, val]) => (
                    <div
                      key={key}
                      className="rounded-xl bg-[#101218] border border-[#242836] p-3"
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        {key}
                      </p>
                      <p className="text-sm font-bold text-white mt-0.5 truncate" title={val}>
                        {val}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Full Description */}
                <div className="pt-4 border-t border-[#232735] space-y-2.5">
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-300">
                    Offer Description & Instructions
                  </h2>
                  <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                    {offer.description}
                  </p>
                </div>
              </div>
            </div>

            {/* Seller Profile Card */}
            <div className="rounded-3xl bg-[#161821] border border-[#262a37] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Link href={`/sellers/${encodeURIComponent(seller.username)}`}>
                    <SellerAvatar
                      username={seller.username}
                      color={seller.avatarColor}
                      isOnline={seller.isOnline}
                      size="lg"
                    />
                  </Link>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/sellers/${encodeURIComponent(seller.username)}`}
                        className="text-lg font-extrabold text-white hover:text-[#ffc20a] transition"
                      >
                        {seller.username}
                      </Link>
                      {seller.isVerifiedSeller && (
                        <VerifiedBadge label="ID Verified" />
                      )}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ffc20a]/12 border border-[#ffc20a]/30 text-[#ffc20a] text-[10px] font-extrabold">
                        <Award className="w-3 h-3" />
                        Lv.{seller.sellerLevel}
                      </span>
                    </div>
                    <div className="flex items-center flex-wrap gap-3 mt-1.5 text-xs text-zinc-400 tabular-nums">
                      <span className="inline-flex items-center gap-1 font-extrabold text-[#00c853]">
                        <ThumbsUp className="w-3.5 h-3.5" />
                        {seller.sellerRating.toFixed(1)}% positive
                      </span>
                      <span>·</span>
                      <span>
                        <strong className="text-white">
                          {seller.completedOrders.toLocaleString()}
                        </strong>{" "}
                        completed orders
                      </span>
                      <span>·</span>
                      <span>Avg. {seller.avgDeliveryMinutes}m delivery</span>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/sellers/${encodeURIComponent(seller.username)}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1f222e] hover:bg-[#272b3a] border border-[#2f3446] text-xs font-bold text-white self-start sm:self-center transition"
                >
                  <Store className="w-3.5 h-3.5 text-[#ffc20a]" />
                  View Storefront
                </Link>
              </div>

              {seller.bio && (
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed bg-[#101218] border border-[#232735] rounded-2xl p-4">
                  {seller.bio}
                </p>
              )}

              {/* Seller Reviews */}
              {reviews.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-400">
                    Recent Verified Feedback for {seller.username}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {reviews.slice(0, 4).map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-2xl bg-[#101218] border border-[#232735] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <TrustStars rating={rev.rating} size="xs" />
                          <span className="text-[10px] text-zinc-500">
                            {timeAgo(rev.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-300 line-clamp-3 leading-relaxed">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          <span className="text-zinc-300 font-semibold">
                            {rev.buyerUsername}
                          </span>{" "}
                          · {rev.gameName}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 4 COLS: STICKY TRADESHIELD CHECKOUT CARD */}
          <div className="lg:col-span-4 lg:sticky lg:top-22">
            <form
              onSubmit={handleCheckout}
              className="rounded-3xl bg-[#161821] border border-[#2c3142] shadow-2xl overflow-hidden"
            >
              {/* Top Price Header */}
              <div className="p-5 bg-gradient-to-br from-[#1d1a11] via-[#161821] to-[#161821] border-b border-[#262a37]">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Unit Price ({offer.unitLabel})
                    </p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-3xl font-extrabold text-[#ffc20a] tabular-nums">
                        {formatMoney(offer.price, currency, {
                          unitMode: offer.category === "currency",
                        })}
                      </span>
                      {origPrice && origPrice > unitPrice && (
                        <span className="text-sm text-zinc-500 line-through tabular-nums">
                          {formatMoney(origPrice, currency, {
                            unitMode: offer.category === "currency",
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      isOutOfStock
                        ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                        : "bg-emerald-500/15 text-[#00c853] border border-emerald-500/30"
                    }`}
                  >
                    {isOutOfStock ? "Out of stock" : "In stock"}
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* Quantity Selector */}
                {isStackable && !isOutOfStock && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-bold text-zinc-200">
                        Quantity ({offer.unitLabel})
                      </label>
                      <span className="text-zinc-400 tabular-nums">
                        Min {offer.minQuantity} · Max {offer.stockQuantity.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity((q) => Math.max(offer.minQuantity, q - stepAmount))
                        }
                        className="w-10 h-10 rounded-xl bg-[#101218] border border-[#2a2e3d] hover:border-[#ffc20a] text-white flex items-center justify-center transition cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        type="number"
                        min={offer.minQuantity}
                        max={offer.stockQuantity}
                        value={quantity}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          if (Number.isFinite(v)) {
                            setQuantity(
                              Math.min(offer.stockQuantity, Math.max(offer.minQuantity, v))
                            );
                          }
                        }}
                        className="flex-1 h-10 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-center text-sm font-extrabold text-white tabular-nums focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity((q) => Math.min(offer.stockQuantity, q + stepAmount))
                        }
                        className="w-10 h-10 rounded-xl bg-[#101218] border border-[#2a2e3d] hover:border-[#ffc20a] text-white flex items-center justify-center transition cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Delivery Target */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="delivery-target"
                    className="block text-xs font-bold text-zinc-200"
                  >
                    Delivery Details <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="delivery-target"
                    type="text"
                    required
                    value={deliveryTarget}
                    onChange={(e) => setDeliveryTarget(e.target.value)}
                    placeholder={targetPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                  />
                  <p className="text-[11px] text-zinc-500">
                    Shared only with the verified seller inside your private Order Room.
                  </p>
                </div>

                {/* Payment Method */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-200">
                      Payment Method
                    </span>
                    {user && (
                      <button
                        type="button"
                        onClick={() => setWalletOpen(true)}
                        className="text-[11px] font-bold text-[#ffc20a] hover:underline cursor-pointer"
                      >
                        + Top up wallet
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {PAYMENT_OPTIONS.map((pm) => {
                      const Icon = pm.icon;
                      const selected = paymentMethod === pm.id;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPaymentMethod(pm.id)}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                            selected
                              ? "bg-[#ffc20a]/10 border-[#ffc20a] text-white"
                              : "bg-[#101218] border-[#262a37] text-zinc-300 hover:border-zinc-500"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                selected ? "text-[#ffc20a]" : "text-zinc-400"
                              }`}
                            />
                            <span className="min-w-0">
                              <span className="block text-xs font-bold leading-tight">
                                {pm.label}
                              </span>
                              <span className="block text-[10px] text-zinc-400">
                                {pm.id === "wallet" && user
                                  ? `Balance: ${formatMoney(user.walletBalance, currency)}`
                                  : pm.sub}
                              </span>
                            </span>
                          </span>
                          <span
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              selected ? "border-[#ffc20a]" : "border-zinc-600"
                            }`}
                          >
                            {selected && (
                              <span className="w-2 h-2 rounded-full bg-[#ffc20a]" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="rounded-2xl bg-[#101218] border border-[#232735] p-3.5 space-y-2 text-xs tabular-nums">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span>
                      Subtotal ({quantity.toLocaleString()} × {offer.unitLabel})
                    </span>
                    <span className="text-zinc-200 font-semibold">
                      {formatMoney(subtotal, currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#00c853]" />
                      TradeShield™ Fee (3%)
                    </span>
                    <span className="text-zinc-200 font-semibold">
                      {formatMoney(platformFee, currency)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#232735] flex items-center justify-between">
                    <span className="text-sm font-extrabold text-white">Total Due</span>
                    <span className="text-lg font-extrabold text-[#ffc20a]">
                      {formatMoney(total, currency)}
                    </span>
                  </div>
                </div>

                {errorMsg && (
                  <div className="rounded-xl bg-rose-500/12 border border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {walletTooLow && !errorMsg && (
                  <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
                    Wallet balance is below {formatMoney(total, currency)}. Click{" "}
                    <button
                      type="button"
                      onClick={() => setWalletOpen(true)}
                      className="underline font-bold"
                    >
                      Top up wallet
                    </button>{" "}
                    or choose Card / Crypto above.
                  </p>
                )}

                {/* Buy CTA */}
                <button
                  type="submit"
                  disabled={submitting || isOutOfStock || isOwnListing}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-sm font-extrabold transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed gold-glow cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Locking Escrow...
                    </>
                  ) : isOutOfStock ? (
                    "Currently Out of Stock"
                  ) : isOwnListing ? (
                    "Your Active Listing"
                  ) : !user ? (
                    <>
                      <Lock className="w-4 h-4" />
                      Sign In & Buy · {formatMoney(total, currency)}
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4.5 h-4.5" />
                      Buy Now · {formatMoney(total, currency)}
                    </>
                  )}
                </button>

                {isOwnListing && (
                  <Link
                    href="/sell"
                    className="block w-full text-center text-xs font-bold text-[#ffc20a] hover:underline"
                  >
                    Manage this listing in Seller Center →
                  </Link>
                )}

                {/* Guarantee Bullets */}
                <div className="pt-2 space-y-2 text-[11px] text-zinc-400">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00c853] shrink-0" />
                    <span>Payment held in escrow until you confirm receipt</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00c853] shrink-0" />
                    <span>
                      {offer.warrantyDays}-day TradeShield™ replacement or refund
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00c853] shrink-0" />
                    <span>Live encrypted chat directly with {seller.username}</span>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Similar Offers */}
        {similarOffers.length > 0 && (
          <section className="space-y-5 pt-4 border-t border-[#222634]">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-white">
                More {game.name} Offers
              </h2>
              <Link
                href={`/games/${game.slug}/${offer.category}`}
                className="text-xs font-bold text-[#ffc20a] hover:underline"
              >
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {similarOffers.map((item) => (
                <OfferCard key={item.id} offer={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      <WalletModal open={walletOpen} onClose={() => setWalletOpen(false)} />
    </>
  );
}
