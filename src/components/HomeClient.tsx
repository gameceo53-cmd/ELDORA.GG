"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORIES, formatMoney, timeAgo } from "@/lib/constants";
import type { GameWithStats, ListingCardData } from "@/lib/queries";
import { useApp } from "./AppProvider";
import { CategoryIcon } from "./CategoryIcon";
import { OfferCard } from "./OfferCard";
import { TrustStars, SellerAvatar } from "./TrustStars";
import {
  Search,
  ShieldCheck,
  Zap,
  Clock,
  ArrowRight,
  Lock,
  CheckCircle2,
  Flame,
  TrendingUp,
  Sparkles,
  Store,
} from "lucide-react";

type ReviewItem = {
  id: string;
  sellerUsername: string;
  gameName: string;
  category: string;
  rating: number;
  comment: string;
  createdAt: string;
  buyerUsername: string;
  buyerAvatarColor: string;
};

const QUICK_SEARCH_PILLS = [
  { label: "OSRS Gold", href: "/games/old-school-runescape/currency" },
  { label: "Valorant Accounts", href: "/games/valorant/accounts" },
  { label: "Tax-Covered Robux", href: "/games/roblox/currency" },
  { label: "Fortnite OG", href: "/games/fortnite/accounts" },
  { label: "GTA 5 Accounts", href: "/games/gta-5/accounts" },
  { label: "WoW Gold", href: "/games/world-of-warcraft/currency" },
  { label: "CS2 Knives", href: "/games/counter-strike-2/items" },
  { label: "Genshin Crystals", href: "/games/genshin-impact/topups" },
];

export function HomeClient({
  games,
  featuredListings,
  reviews,
  totalOffersCount,
}: {
  games: GameWithStats[];
  featuredListings: ListingCardData[];
  reviews: ReviewItem[];
  totalOffersCount: number;
}) {
  const router = useRouter();
  const { currency } = useApp();

  const [heroQuery, setHeroQuery] = useState("");
  const [heroFocused, setHeroFocused] = useState(false);
  const [selectedGameCat, setSelectedGameCat] = useState<string>("all");
  const [featuredTab, setFeaturedTab] = useState<string>("all");

  const filteredGames = useMemo(() => {
    if (selectedGameCat === "all") return games;
    return games.filter((g) => g.supportedCategories?.includes(selectedGameCat));
  }, [games, selectedGameCat]);

  const filteredFeatured = useMemo(() => {
    if (featuredTab === "all") return featuredListings.slice(0, 8);
    return featuredListings
      .filter((l) => l.category === featuredTab)
      .slice(0, 8);
  }, [featuredListings, featuredTab]);

  const heroMatches = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (!q) return [];
    return games
      .filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.shortName.toLowerCase().includes(q) ||
          g.tagline.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [games, heroQuery]);

  function onHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = heroQuery.trim();
    if (!q) {
      router.push("/browse");
      return;
    }
    router.push(`/browse?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className="min-w-0">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#222634] bg-[#0b0c10]">
        {/* Background Key Art */}
        <div className="absolute inset-0">
          <img
            src="/images/hero-banner.jpg"
            alt="Eldora gaming marketplace digital vault"
            className="w-full h-full object-cover object-right opacity-95"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#08090c] via-[#08090c]/80 via-50% to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f1014] via-transparent to-[#08090c]/45" />
        </div>

        <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-6">
              {/* Eyebrow Trust Pill */}
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#141720]/90 border border-[#00c853]/35 backdrop-blur-md">
                <ShieldCheck className="w-4 h-4 text-[#00c853] shrink-0" />
                <span className="text-xs font-bold text-zinc-200">
                  Protected by{" "}
                  <span className="text-[#00c853]">TradeShield™</span> Escrow
                </span>
                <span className="hidden sm:inline text-zinc-600">|</span>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <TrustStars rating={5} size="xs" />
                  4.8 / 5
                </span>
              </div>

              {/* Main Headline */}
              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-white leading-[1.06]">
                  The Ultimate Marketplace{" "}
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#ffe066] via-[#ffc20a] to-[#f59e0b]">
                    for True Gamers.
                  </span>
                </h1>
                <p className="text-base sm:text-lg text-zinc-300 max-w-2xl leading-relaxed">
                  Trade in-game currency, stacked accounts, discounted top-ups, rare skins,
                  and rank boosting with verified sellers. Instant delivery & 100% escrow security.
                </p>
              </div>

              {/* Hero Live Search Bar */}
              <div className="relative max-w-2xl">
                <form
                  onSubmit={onHeroSearch}
                  className="flex items-center gap-2 p-1.5 rounded-2xl bg-[#14161f]/95 border border-[#32374a] focus-within:border-[#ffc20a] shadow-2xl shadow-black/60 backdrop-blur-md transition"
                >
                  <Search className="w-5 h-5 text-zinc-400 ml-3 shrink-0" />
                  <input
                    type="text"
                    value={heroQuery}
                    onFocus={() => setHeroFocused(true)}
                    onBlur={() => setTimeout(() => setHeroFocused(false), 180)}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Search OSRS Gold, Valorant Immortal, Robux, CS2 Butterfly..."
                    className="flex-1 min-w-0 bg-transparent text-sm sm:text-base text-white placeholder:text-zinc-500 py-2.5 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-5 sm:px-7 py-2.5 sm:py-3 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-sm font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer"
                  >
                    Search
                  </button>
                </form>

                {/* Instant Game Match Dropdown */}
                {heroFocused && heroMatches.length > 0 && (
                  <div className="absolute left-0 right-0 mt-2 rounded-2xl border border-[#2a2e3d] bg-[#161820]/98 backdrop-blur-xl shadow-2xl p-2 z-40">
                    <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Jump Straight to Game
                    </p>
                    {heroMatches.map((g) => (
                      <Link
                        key={g.id}
                        href={`/games/${g.slug}/${g.supportedCategories[0] ?? "accounts"}`}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-[#222634] transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={g.coverImage}
                            alt={g.name}
                            className="w-9 h-9 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">
                              {g.name}
                            </p>
                            <p className="text-xs text-zinc-400 truncate">
                              {g.tagline}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#ffc20a] shrink-0">
                          {g.activeOfferCount} offers →
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Trending Quick Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-zinc-400 mr-1">
                  <TrendingUp className="w-3.5 h-3.5 text-[#ffc20a]" />
                  Trending:
                </span>
                {QUICK_SEARCH_PILLS.map((pill) => (
                  <Link
                    key={pill.label}
                    href={pill.href}
                    className="px-3 py-1.5 rounded-full bg-[#161923]/85 hover:bg-[#ffc20a]/15 border border-[#2a2e3d] hover:border-[#ffc20a]/50 text-xs font-semibold text-zinc-200 hover:text-[#ffc20a] transition"
                  >
                    {pill.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Right Subtle Floating Escrow Pill — Keeps Golden Knight Artwork Unobstructed */}
            <div className="hidden lg:flex lg:col-span-5 justify-end">
              <Link
                href="/tradeshield"
                className="group inline-flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-[#0f1014]/82 hover:bg-[#14161e]/92 border border-[#ffc20a]/35 backdrop-blur-md shadow-2xl transition"
              >
                <span className="w-10 h-10 rounded-xl bg-[#00c853]/18 border border-[#00c853]/40 text-[#00c853] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div className="text-left">
                  <p className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00c853] animate-pulse" />
                    TradeShield™ Vault Active
                  </p>
                  <p className="text-[11px] text-zinc-300 tabular-nums">
                    {totalOffersCount} live offers · 24/7 Escrow Guarantee
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#ffc20a] group-hover:translate-x-0.5 transition shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST METRICS STRIP */}
      <section className="border-b border-[#202431] bg-[#12141b]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <TrustStars rating={5} size="xs" />
            <div>
              <p className="text-sm font-extrabold text-white tabular-nums">4.8 / 5.0</p>
              <p className="text-[11px] text-zinc-400">82,400+ verified reviews</p>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#ffc20a]/12 text-[#ffc20a] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-white tabular-nums">4,250,000+</p>
              <p className="text-[11px] text-zinc-400">Completed safe trades</p>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#00c853]/12 text-[#00c853] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-white tabular-nums">&lt; 5 Minutes</p>
              <p className="text-[11px] text-zinc-400">Avg. order delivery speed</p>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-sky-500/12 text-sky-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-white">100% Protected</p>
              <p className="text-[11px] text-zinc-400">Money-back escrow vault</p>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTAINER */}
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 space-y-16 pt-12">
        {/* 6 CATEGORY QUICK-SHOWCASE TILES */}
        <section>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/browse?category=${cat.slug}`}
                className="group relative rounded-2xl bg-[#161821] border border-[#252936] hover:border-[#ffc20a]/60 hover:bg-[#1c1f2b] p-4 flex flex-col gap-2.5 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-[#ffc20a]/12 group-hover:bg-[#ffc20a] text-[#ffc20a] group-hover:text-[#0f1014] flex items-center justify-center transition">
                    <CategoryIcon slug={cat.slug} className="w-5 h-5" />
                  </span>
                  <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-[#ffc20a] group-hover:translate-x-0.5 transition" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-white group-hover:text-[#ffc20a] transition">
                    {cat.label}
                  </h2>
                  <p className="text-[11px] text-zinc-400 line-clamp-2 mt-0.5 leading-snug">
                    {cat.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* POPULAR GAMES BY CATEGORY */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Popular Games
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Pick a game and jump straight into verified player-to-player offers.
              </p>
            </div>
            <Link
              href="/browse"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#ffc20a] hover:underline self-start md:self-auto"
            >
              Browse all {totalOffersCount} offers
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Interactive Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedGameCat("all")}
              className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap border transition cursor-pointer ${
                selectedGameCat === "all"
                  ? "bg-[#ffc20a] text-[#0f1014] border-[#ffc20a]"
                  : "bg-[#161821] text-zinc-300 border-[#262a37] hover:border-zinc-500 hover:text-white"
              }`}
            >
              All Games ({games.length})
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedGameCat(cat.slug)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                  selectedGameCat === cat.slug
                    ? "bg-[#ffc20a] text-[#0f1014] border-[#ffc20a]"
                    : "bg-[#161821] text-zinc-300 border-[#262a37] hover:border-zinc-500 hover:text-white"
                }`}
              >
                <CategoryIcon slug={cat.slug} className="w-3.5 h-3.5" />
                {cat.label}
              </button>
            ))}
          </div>

          {/* Game Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGames.map((g) => {
              const targetCat =
                selectedGameCat === "all"
                  ? g.supportedCategories[0] ?? "accounts"
                  : selectedGameCat;
              const catCount =
                selectedGameCat === "all"
                  ? g.activeOfferCount
                  : g.categoryCounts[selectedGameCat] ?? 0;

              return (
                <div
                  key={g.id}
                  className="group relative rounded-2xl bg-[#161821] border border-[#262a37] hover:border-[#ffc20a]/60 overflow-hidden transition-all shadow-lg shadow-black/25 flex flex-col"
                >
                  <Link
                    href={`/games/${g.slug}/${targetCat}`}
                    className="relative h-44 w-full overflow-hidden block"
                  >
                    <img
                      src={g.coverImage}
                      alt={g.name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#161821] via-[#161821]/35 to-black/20" />

                    {/* Top badges */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                      {g.isTrending ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ffc20a] text-[#0f1014] text-[10px] font-extrabold uppercase tracking-wider shadow">
                          <Flame className="w-3 h-3 fill-current" />
                          Hot
                        </span>
                      ) : (
                        <span />
                      )}
                      <span className="px-2.5 py-1 rounded-full bg-[#0f1014]/80 backdrop-blur-sm border border-white/10 text-[11px] font-bold text-zinc-200 tabular-nums">
                        {catCount} offer{catCount === 1 ? "" : "s"}
                      </span>
                    </div>

                    {/* Title overlay */}
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-lg font-extrabold text-white leading-tight group-hover:text-[#ffc20a] transition truncate">
                          {g.name}
                        </h3>
                        <p className="text-xs text-zinc-300 line-clamp-1 mt-0.5">
                          {g.tagline}
                        </p>
                      </div>
                      {g.startingPrice !== null && (
                        <div className="text-right shrink-0">
                          <p className="text-[10px] text-zinc-400 uppercase font-bold">
                            From
                          </p>
                          <p className="text-sm font-extrabold text-[#ffc20a] tabular-nums">
                            {formatMoney(g.startingPrice, currency, {
                              unitMode: g.startingPrice < 1,
                            })}
                          </p>
                        </div>
                      )}
                    </div>
                  </Link>

                  {/* Quick Category Shortcut Chips */}
                  <div className="px-4 py-3 bg-[#14161e] border-t border-[#232735] flex flex-wrap gap-1.5">
                    {g.supportedCategories.map((cSlug) => {
                      const cMeta = CATEGORIES.find((c) => c.slug === cSlug);
                      if (!cMeta) return null;
                      return (
                        <Link
                          key={cSlug}
                          href={`/games/${g.slug}/${cSlug}`}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                            selectedGameCat === cSlug
                              ? "bg-[#ffc20a]/15 border-[#ffc20a]/50 text-[#ffc20a]"
                              : "bg-[#1a1d27] border-[#262a37] text-zinc-300 hover:border-[#ffc20a]/50 hover:text-[#ffc20a]"
                          }`}
                        >
                          <CategoryIcon slug={cSlug} className="w-3 h-3" />
                          {cMeta.shortLabel}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* FEATURED FLASH DEALS & VERIFIED OFFERS */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#ffc20a] mb-1">
                <Flame className="w-3.5 h-3.5 fill-current" />
                Hot Marketplace Picks
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Featured Verified Offers
              </h2>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { key: "all", label: "All Deals" },
                { key: "accounts", label: "Accounts" },
                { key: "currency", label: "Currency" },
                { key: "topups", label: "Top Ups" },
                { key: "items", label: "Items" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setFeaturedTab(t.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    featuredTab === t.key
                      ? "bg-[#232735] text-[#ffc20a] border border-[#ffc20a]/40"
                      : "text-zinc-400 hover:text-white border border-transparent"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredFeatured.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>

          <div className="text-center pt-2">
            <Link
              href="/browse"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#191b23] hover:bg-[#222532] border border-[#2c3040] hover:border-[#ffc20a]/50 text-sm font-bold text-white transition"
            >
              Explore All Marketplace Offers
              <ArrowRight className="w-4 h-4 text-[#ffc20a]" />
            </Link>
          </div>
        </section>

        {/* TRADESHIELD ESCROW 4-STEP SHOWCASE */}
        <section className="rounded-3xl bg-gradient-to-br from-[#121c18] via-[#151821] to-[#1a1812] border border-[#26352e] p-6 sm:p-10 relative overflow-hidden">
          <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#00c853]/10 blur-3xl pointer-events-none" />
          <div className="absolute -left-24 -bottom-24 w-80 h-80 rounded-full bg-[#ffc20a]/10 blur-3xl pointer-events-none" />

          <div className="relative space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00c853]/15 border border-[#00c853]/35 text-[#00c853] text-xs font-extrabold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  TradeShield™ Escrow Protection
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Every single trade is locked & guaranteed.
                </h2>
                <p className="text-sm text-zinc-300">
                  We hold your payment safely inside Eldora Escrow Vault until the seller
                  delivers and you personally verify your gold, skins, or account access.
                </p>
              </div>
              <Link
                href="/tradeshield"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#00c853] hover:bg-[#00d95b] text-[#07150d] text-sm font-extrabold self-start lg:self-auto whitespace-nowrap transition"
              >
                How TradeShield Works
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  step: "01",
                  title: "Choose a Verified Offer",
                  desc: "Compare real-time unit prices, online status, delivery ETA, and verified % ratings.",
                  icon: Search,
                },
                {
                  step: "02",
                  title: "Fund Escrow Vault",
                  desc: "Pay via Eldora Wallet, Card, Apple Pay, or Crypto. Seller cannot touch funds yet.",
                  icon: Lock,
                },
                {
                  step: "03",
                  title: "Receive & Chat Live",
                  desc: "Coordinate directly inside the encrypted Order Room and receive delivery proof.",
                  icon: Zap,
                },
                {
                  step: "04",
                  title: "Confirm & Warranty",
                  desc: "Click confirm to release payout. Still covered by 14–30 day TradeShield insurance.",
                  icon: CheckCircle2,
                },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.step}
                    className="rounded-2xl bg-[#101218]/85 border border-[#262a37] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-10 h-10 rounded-xl bg-[#00c853]/12 text-[#00c853] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="font-mono text-xs font-bold text-zinc-500">
                        STEP {s.step}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-white">{s.title}</h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">{s.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* VERIFIED BUYER REVIEWS */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <TrustStars rating={5} size="sm" />
                <span className="text-xs font-extrabold text-[#00b67a] uppercase tracking-wider">
                  Excellent · 4.8 out of 5
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Recent Verified Reviews
              </h2>
            </div>
            <p className="text-xs text-zinc-400">
              100% tied to completed TradeShield™ escrow orders
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {reviews.slice(0, 8).map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl bg-[#161821] border border-[#262a37] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <TrustStars rating={rev.rating} size="xs" />
                    <span className="text-[11px] text-zinc-500">
                      {timeAgo(rev.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-zinc-200 leading-relaxed line-clamp-4">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="pt-3 border-t border-[#232735] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-[#101218] border border-[#262a37] text-zinc-300 font-semibold truncate max-w-[140px]">
                      {rev.gameName}
                    </span>
                    <Link
                      href={`/sellers/${encodeURIComponent(rev.sellerUsername)}`}
                      className="text-[#ffc20a] hover:underline font-semibold truncate"
                    >
                      @{rev.sellerUsername}
                    </Link>
                  </div>
                  <div className="flex items-center gap-2">
                    <SellerAvatar
                      username={rev.buyerUsername}
                      color={rev.buyerAvatarColor}
                      isOnline={false}
                      size="xs"
                    />
                    <span className="text-xs font-bold text-white">
                      {rev.buyerUsername}
                    </span>
                    <span className="text-[10px] text-[#00c853] font-semibold">
                      · Verified Buyer
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* START SELLING CTA BANNER */}
        <section className="rounded-3xl bg-gradient-to-r from-[#241d0b] via-[#191b23] to-[#161821] border border-[#ffc20a]/35 p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#ffc20a]">
              <Store className="w-4 h-4" />
              Eldora Seller Center
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Turn your gaming grind into instant cash.
            </h2>
            <p className="text-sm sm:text-base text-zinc-300">
              List currency, accounts, skins, or boosting services in under 60 seconds.
              Protected against chargebacks with instant payouts to Bank, Crypto, or Card.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/sell"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-sm font-extrabold transition gold-glow"
            >
              Start Selling Now
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#14161e] hover:bg-[#20232f] border border-[#2c3040] text-white text-sm font-bold transition"
            >
              Try Demo Account
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
