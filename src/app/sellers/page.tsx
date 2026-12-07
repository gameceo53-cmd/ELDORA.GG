import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getRecentReviews, queryListings } from "@/lib/queries";
import { SellerAvatar, TrustStars, VerifiedBadge } from "@/components/TrustStars";
import { OfferCard } from "@/components/OfferCard";
import { timeAgo } from "@/lib/constants";
import {
  ThumbsUp,
  Clock,
  Award,
  ShieldCheck,
  Calendar,
  Package,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SellerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const decoded = decodeURIComponent(username);

  const [seller] = await db
    .select({
      id: users.id,
      username: users.username,
      avatarColor: users.avatarColor,
      bio: users.bio,
      isOnline: users.isOnline,
      isVerifiedSeller: users.isVerifiedSeller,
      sellerLevel: users.sellerLevel,
      sellerRating: users.sellerRating,
      completedOrders: users.completedOrders,
      avgDeliveryMinutes: users.avgDeliveryMinutes,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.username, decoded))
    .limit(1);

  if (!seller) {
    notFound();
  }

  const [sellerListings, sellerReviews] = await Promise.all([
    queryListings({ sellerId: seller.id, limit: 60 }),
    getRecentReviews(20, seller.id),
  ]);

  const joinedYear = new Date(seller.createdAt).getFullYear();

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-8 space-y-10">
      {/* Seller Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#1f1c12] via-[#161821] to-[#121917] border border-[#2a2e3d] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            <SellerAvatar
              username={seller.username}
              color={seller.avatarColor}
              isOnline={seller.isOnline}
              size="lg"
            />
            <div className="space-y-1.5">
              <div className="flex items-center flex-wrap gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {seller.username}
                </h1>
                {seller.isVerifiedSeller && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[#00c853] text-xs font-bold">
                    <VerifiedBadge />
                    ID Verified Seller
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ffc20a]/15 border border-[#ffc20a]/35 text-[#ffc20a] text-xs font-extrabold">
                  <Award className="w-3.5 h-3.5" />
                  Level {seller.sellerLevel}
                </span>
              </div>
              <p className="text-xs text-zinc-400 flex items-center flex-wrap gap-3">
                <span className={seller.isOnline ? "text-[#00c853] font-bold" : "text-zinc-400"}>
                  ● {seller.isOnline ? "Online now" : "Currently away"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Member since {joinedYear}
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00c853]" />
                  TradeShield™ Insured Store
                </span>
              </p>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl bg-[#101218]/90 border border-[#262a37] px-4 py-3 text-center">
              <p className="text-lg sm:text-xl font-extrabold text-[#00c853] tabular-nums inline-flex items-center gap-1">
                <ThumbsUp className="w-4 h-4" />
                {seller.sellerRating.toFixed(1)}%
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mt-0.5">
                Positive
              </p>
            </div>
            <div className="rounded-2xl bg-[#101218]/90 border border-[#262a37] px-4 py-3 text-center">
              <p className="text-lg sm:text-xl font-extrabold text-white tabular-nums">
                {seller.completedOrders.toLocaleString()}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mt-0.5">
                Orders Sold
              </p>
            </div>
            <div className="rounded-2xl bg-[#101218]/90 border border-[#262a37] px-4 py-3 text-center">
              <p className="text-lg sm:text-xl font-extrabold text-[#ffc20a] tabular-nums inline-flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {seller.avgDeliveryMinutes}m
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mt-0.5">
                Avg Speed
              </p>
            </div>
          </div>
        </div>

        {seller.bio && (
          <p className="text-sm text-zinc-300 leading-relaxed max-w-4xl border-t border-[#262a37] pt-4">
            {seller.bio}
          </p>
        )}
      </section>

      {/* Active Offers */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-[#ffc20a]" />
            Active Offers ({sellerListings.length})
          </h2>
          <Link
            href="/browse"
            className="text-xs font-bold text-[#ffc20a] hover:underline"
          >
            Browse all sellers →
          </Link>
        </div>

        {sellerListings.length === 0 ? (
          <div className="rounded-2xl bg-[#161821] border border-[#262a37] p-10 text-center text-sm text-zinc-400">
            This user has no active offers right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {sellerListings.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        )}
      </section>

      {/* Verified Reviews */}
      <section className="space-y-5 pt-4 border-t border-[#222634]">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-white">
            Verified Buyer Reviews ({sellerReviews.length})
          </h2>
          <div className="flex items-center gap-2">
            <TrustStars rating={5} size="xs" />
            <span className="text-xs font-bold text-[#00c853]">
              {seller.sellerRating.toFixed(1)}%
            </span>
          </div>
        </div>

        {sellerReviews.length === 0 ? (
          <div className="rounded-2xl bg-[#161821] border border-[#262a37] p-10 text-center text-sm text-zinc-400">
            No written reviews yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sellerReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl bg-[#161821] border border-[#262a37] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <TrustStars rating={rev.rating} size="xs" />
                  <span className="text-[11px] text-zinc-500">
                    {timeAgo(rev.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-zinc-200 leading-relaxed">
                  &ldquo;{rev.comment}&rdquo;
                </p>
                <div className="pt-2 border-t border-[#232735] flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-bold text-white">{rev.buyerUsername}</span>
                  <span className="capitalize">
                    {rev.gameName} · {rev.category}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
