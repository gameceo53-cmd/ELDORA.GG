"use client";

import React from "react";
import Link from "next/link";
import { useApp } from "./AppProvider";
import { SellerAvatar, VerifiedBadge } from "./TrustStars";
import { formatDeliveryEta, formatMoney } from "@/lib/constants";
import type { ListingCardData } from "@/lib/queries";
import { Zap, Clock, ShieldCheck, ThumbsUp, ArrowRight } from "lucide-react";

export function OfferCard({ offer }: { offer: ListingCardData }) {
  const { currency } = useApp();
  const isUnitPrice = offer.category === "currency";
  const priceNum = parseFloat(offer.price);
  const origNum = offer.originalPrice ? parseFloat(offer.originalPrice) : null;
  const discountPct =
    origNum && origNum > priceNum
      ? Math.round(((origNum - priceNum) / origNum) * 100)
      : null;

  const attrEntries = Object.entries(offer.attributes ?? {}).slice(0, 3);

  return (
    <Link
      href={`/offers/${offer.id}`}
      className="group flex flex-col rounded-2xl bg-[#191b23] border border-[#262a37] hover:border-[#ffc20a]/60 hover:bg-[#1e212b] transition-all overflow-hidden shadow-lg shadow-black/20"
    >
      {/* Top Thumbnail Band */}
      <div className="relative h-36 w-full overflow-hidden bg-[#11131a]">
        <img
          src={offer.thumbnailUrl || offer.gameCoverImage}
          alt={offer.title}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#191b23] via-[#191b23]/30 to-black/25" />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0f1014]/85 backdrop-blur-sm border border-white/10 text-[10px] font-extrabold uppercase tracking-wider text-white">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: offer.gameAccentColor }}
            />
            {offer.gameShortName} · {offer.serverRegion}
          </span>
          {discountPct && discountPct >= 5 && (
            <span className="px-2 py-0.5 rounded-md bg-[#ff4757] text-white text-[10px] font-extrabold tabular-nums shadow">
              -{discountPct}%
            </span>
          )}
        </div>

        {/* Bottom Left Delivery Badge */}
        <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5">
          {offer.deliveryType === "instant" ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#ffc20a] text-[#0f1014] text-[10px] font-extrabold">
              <Zap className="w-3 h-3 fill-current" />
              Instant
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0f1014]/85 border border-white/15 text-zinc-200 text-[10px] font-bold">
              <Clock className="w-3 h-3 text-[#ffc20a]" />
              {formatDeliveryEta(offer.deliveryTimeMinutes, offer.deliveryType)}
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold backdrop-blur-sm">
            <ShieldCheck className="w-3 h-3" />
            {offer.warrantyDays}d
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col p-4 gap-3">
        <div className="space-y-2 flex-1">
          <h3 className="text-[14px] font-bold text-white leading-snug line-clamp-2 group-hover:text-[#ffc20a] transition">
            {offer.title}
          </h3>

          {attrEntries.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {attrEntries.map(([k, v]) => (
                <span
                  key={k}
                  className="px-2 py-0.5 rounded-md bg-[#11131a] border border-[#262a37] text-[11px] font-medium text-zinc-300"
                >
                  {v}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Price Row */}
        <div className="pt-2.5 border-t border-[#262a37]/80 flex items-end justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold text-white tabular-nums group-hover:text-[#ffc20a] transition">
                {formatMoney(offer.price, currency, { unitMode: isUnitPrice })}
              </span>
              {origNum && origNum > priceNum && (
                <span className="text-xs text-zinc-500 line-through tabular-nums">
                  {formatMoney(origNum, currency, { unitMode: isUnitPrice })}
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-400">
              per {offer.unitLabel} · {offer.stockQuantity.toLocaleString()} in stock
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#242836] group-hover:bg-[#ffc20a] text-white group-hover:text-[#0f1014] text-xs font-extrabold transition shrink-0">
            Buy
            <ArrowRight className="w-3 h-3" />
          </span>
        </div>

        {/* Seller Strip */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222634] text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <SellerAvatar
              username={offer.seller.username}
              color={offer.seller.avatarColor}
              isOnline={offer.seller.isOnline}
              size="xs"
            />
            <span className="font-semibold text-zinc-200 truncate">
              {offer.seller.username}
            </span>
            {offer.seller.isVerifiedSeller && <VerifiedBadge />}
          </div>
          <div className="flex items-center gap-1 text-[11px] shrink-0 tabular-nums">
            <ThumbsUp className="w-3 h-3 text-[#00c853]" />
            <span className="font-bold text-[#00c853]">
              {offer.seller.sellerRating.toFixed(1)}%
            </span>
            <span className="text-zinc-500">
              ({offer.seller.completedOrders.toLocaleString()})
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function CurrencyOfferRow({
  offer,
  desiredQuantity,
  isRecommended = false,
}: {
  offer: ListingCardData;
  desiredQuantity: number;
  isRecommended?: boolean;
}) {
  const { currency } = useApp();
  const unitPrice = parseFloat(offer.price);
  const effectiveQty = Math.min(
    offer.stockQuantity,
    Math.max(offer.minQuantity, desiredQuantity || offer.minQuantity)
  );
  const totalEst = unitPrice * effectiveQty;

  return (
    <div
      className={`rounded-2xl border p-4 transition-all ${
        isRecommended
          ? "bg-gradient-to-r from-[#1f1c12] via-[#191b23] to-[#191b23] border-[#ffc20a]/60 shadow-[0_0_28px_-10px_rgba(255,194,10,0.35)]"
          : "bg-[#191b23] border-[#262a37] hover:border-[#ffc20a]/45 hover:bg-[#1e212b]"
      }`}
    >
      {isRecommended && (
        <div className="mb-2.5 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ffc20a] text-[#0f1014] text-[10px] font-extrabold uppercase tracking-wider">
            <Zap className="w-3 h-3 fill-current" />
            Best Value · Featured Seller
          </span>
          <span className="text-[11px] text-zinc-400">
            TradeShield™ verified speed & lowest unit price
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-4">
        {/* Seller & Title */}
        <div className="lg:col-span-5 flex items-start gap-3 min-w-0">
          <Link href={`/sellers/${encodeURIComponent(offer.seller.username)}`}>
            <SellerAvatar
              username={offer.seller.username}
              color={offer.seller.avatarColor}
              isOnline={offer.seller.isOnline}
              size="md"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link
                href={`/sellers/${encodeURIComponent(offer.seller.username)}`}
                className="text-sm font-extrabold text-white hover:text-[#ffc20a] transition"
              >
                {offer.seller.username}
              </Link>
              {offer.seller.isVerifiedSeller && <VerifiedBadge />}
              <span className="px-1.5 py-0.5 rounded bg-[#11131a] border border-[#2a2e3d] text-[10px] font-bold text-zinc-400">
                Lv.{offer.seller.sellerLevel}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-xs tabular-nums">
              <span className="inline-flex items-center gap-1 font-bold text-[#00c853]">
                <ThumbsUp className="w-3 h-3" />
                {offer.seller.sellerRating.toFixed(1)}%
              </span>
              <span className="text-zinc-500">
                {offer.seller.completedOrders.toLocaleString()} orders
              </span>
              <span className="text-zinc-600">·</span>
              <span className={offer.seller.isOnline ? "text-[#00c853]" : "text-zinc-500"}>
                {offer.seller.isOnline ? "Online" : "Away"}
              </span>
            </div>
            <p className="text-xs text-zinc-300 mt-1.5 line-clamp-1">
              {offer.title}
            </p>
          </div>
        </div>

        {/* Delivery & Region */}
        <div className="lg:col-span-2 flex lg:flex-col items-center lg:items-start justify-between gap-1 text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-white">
            {offer.deliveryType === "instant" ? (
              <>
                <Zap className="w-3.5 h-3.5 text-[#ffc20a] fill-current" />
                <span className="text-[#ffc20a]">Instant (~{offer.deliveryTimeMinutes}m)</span>
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                {formatDeliveryEta(offer.deliveryTimeMinutes, offer.deliveryType)}
              </>
            )}
          </span>
          <span className="text-zinc-400">
            {offer.serverRegion} · {offer.platform}
          </span>
        </div>

        {/* Stock & Min Qty */}
        <div className="lg:col-span-2 flex lg:flex-col items-center lg:items-start justify-between gap-0.5 text-xs tabular-nums">
          <span className="font-bold text-white">
            {offer.stockQuantity.toLocaleString()} × {offer.unitLabel}
          </span>
          <span className="text-zinc-400">
            Min. {offer.minQuantity.toLocaleString()} {offer.unitLabel}
          </span>
        </div>

        {/* Unit Price & Total + CTA */}
        <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#262a37]">
          <div className="text-left lg:text-right tabular-nums">
            <p className="text-lg font-extrabold text-[#ffc20a] leading-tight">
              {formatMoney(totalEst, currency)}
            </p>
            <p className="text-[11px] text-zinc-400">
              {formatMoney(offer.price, currency, { unitMode: true })} / {offer.unitLabel}
            </p>
            <p className="text-[10px] text-zinc-500">
              for {effectiveQty.toLocaleString()} × {offer.unitLabel}
            </p>
          </div>
          <Link
            href={`/offers/${offer.id}?qty=${effectiveQty}`}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-xs font-extrabold whitespace-nowrap shrink-0 transition"
          >
            Buy Now
          </Link>
        </div>
      </div>
    </div>
  );
}
