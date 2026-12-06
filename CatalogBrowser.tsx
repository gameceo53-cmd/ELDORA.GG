"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CATEGORIES,
  getCategoryMeta,
  formatMoney,
} from "@/lib/constants";
import type { GameWithStats, ListingCardData } from "@/lib/queries";
import { useApp } from "./AppProvider";
import { CategoryIcon } from "./CategoryIcon";
import { CurrencyOfferRow, OfferCard } from "./OfferCard";
import {
  Search,
  Zap,
  SlidersHorizontal,
  ShieldCheck,
  RotateCcw,
  ChevronRight,
  Calculator,
  Sparkles,
  Loader2,
} from "lucide-react";

type Props = {
  initialListings: ListingCardData[];
  allGames: GameWithStats[];
  activeGame?: GameWithStats | null;
  activeCategory?: string | null;
  initialQuery?: string;
};

export function CatalogBrowser({
  initialListings,
  allGames,
  activeGame = null,
  activeCategory = null,
  initialQuery = "",
}: Props) {
  const router = useRouter();
  const { currency } = useApp();

  const [items, setItems] = useState<ListingCardData[]>(initialListings);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState(initialQuery);
  const [selectedGameSlug, setSelectedGameSlug] = useState(activeGame?.slug ?? "all");
  const [selectedCategory, setSelectedCategory] = useState(activeCategory ?? "all");
  const [server, setServer] = useState("all");
  const [platform, setPlatform] = useState("all");
  const [instantOnly, setInstantOnly] = useState(false);
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("recommended");

  // Currency calculator desired quantity
  const isCurrencyMode =
    activeGame !== null &&
    (selectedCategory === "currency" || selectedCategory === "topups");
  const defaultQty =
    activeGame?.slug === "old-school-runescape" && selectedCategory === "currency"
      ? 100
      : selectedCategory === "currency"
        ? 5
        : 1;
  const [desiredQty, setDesiredQty] = useState<number>(defaultQty);

  const routeKey = `${activeGame?.slug ?? "all"}::${activeCategory ?? "all"}::${initialQuery}`;
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey);
  if (prevRouteKey !== routeKey) {
    setPrevRouteKey(routeKey);
    setItems(initialListings);
    setSelectedGameSlug(activeGame?.slug ?? "all");
    setSelectedCategory(activeCategory ?? "all");
    setServer("all");
    setPlatform("all");
    setDesiredQty(
      activeGame?.slug === "old-school-runescape" && activeCategory === "currency"
        ? 100
        : activeCategory === "currency"
          ? 5
          : 1
    );
  }

  // Refetch from PostgreSQL when filters change
  const [hasInteracted, setHasInteracted] = useState(false);
  useEffect(() => {
    if (!hasInteracted) return;
    let mounted = true;
    const timer = setTimeout(async () => {
      if (mounted) setLoading(true);
      try {
        const sp = new URLSearchParams();
        if (selectedGameSlug !== "all") sp.set("game", selectedGameSlug);
        if (selectedCategory !== "all") sp.set("category", selectedCategory);
        if (q.trim()) sp.set("q", q.trim());
        if (server !== "all") sp.set("server", server);
        if (platform !== "all") sp.set("platform", platform);
        if (instantOnly) sp.set("instant", "true");
        if (onlineOnly) sp.set("online", "true");
        if (minPrice.trim()) sp.set("minPrice", minPrice.trim());
        if (maxPrice.trim()) sp.set("maxPrice", maxPrice.trim());
        if (sort) sp.set("sort", sort);

        const res = await fetch(`/api/listings?${sp.toString()}`, {
          cache: "no-store",
        });
        if (res.ok && mounted) {
          const data = await res.json();
          setItems(data.listings ?? []);
        }
      } catch {
        // ignore transient error
      } finally {
        if (mounted) setLoading(false);
      }
    }, 180);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [
    hasInteracted,
    selectedGameSlug,
    selectedCategory,
    q,
    server,
    platform,
    instantOnly,
    onlineOnly,
    minPrice,
    maxPrice,
    sort,
  ]);

  const displayedItems = useMemo(() => {
    if (!isCurrencyMode || desiredQty <= 1) return items;
    const enough = items.filter((l) => l.stockQuantity >= desiredQty);
    return enough.length > 0 ? enough : items;
  }, [items, isCurrencyMode, desiredQty]);

  const servers = activeGame?.servers ?? ["Global", "NA", "EU", "EUW", "America", "Europe", "Main Game"];
  const platforms = activeGame?.platforms ?? ["PC", "PlayStation", "Xbox", "Mobile"];

  const lowestUnitPrice = useMemo(() => {
    if (displayedItems.length === 0) return null;
    return Math.min(...displayedItems.map((i) => parseFloat(i.price)));
  }, [displayedItems]);

  function resetFilters() {
    setHasInteracted(true);
    setQ("");
    if (!activeGame) setSelectedGameSlug("all");
    if (!activeCategory) setSelectedCategory("all");
    setServer("all");
    setPlatform("all");
    setInstantOnly(false);
    setOnlineOnly(false);
    setMinPrice("");
    setMaxPrice("");
    setSort("recommended");
  }

  const hasActiveFilters =
    q.trim().length > 0 ||
    server !== "all" ||
    platform !== "all" ||
    instantOnly ||
    onlineOnly ||
    minPrice !== "" ||
    maxPrice !== "" ||
    (!activeGame && selectedGameSlug !== "all") ||
    (!activeCategory && selectedCategory !== "all");

  const catMeta = activeCategory ? getCategoryMeta(activeCategory) : null;

  const qtyPresets =
    activeGame?.slug === "old-school-runescape" && selectedCategory === "currency"
      ? [50, 100, 250, 500, 1000]
      : selectedCategory === "currency"
        ? [1, 5, 10, 25, 50]
        : [1, 2, 5, 10];

  return (
    <div className="min-w-0">
      {/* GAME OR GLOBAL HERO BANNER */}
      <section className="relative overflow-hidden border-b border-[#222634] bg-[#101218]">
        {activeGame ? (
          <>
            <img
              src={activeGame.coverImage}
              alt={activeGame.name}
              className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0f1014] via-[#0f1014]/88 to-[#0f1014]/55" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0f1014] via-transparent to-[#0f1014]/65" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-[#161510] via-[#11131b] to-[#0f1014]" />
        )}

        <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 pb-7 space-y-5">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Link href="/" className="hover:text-white transition">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
            {activeGame ? (
              <>
                <Link href="/browse" className="hover:text-white transition">
                  Games
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
                <span className="text-zinc-200 font-semibold">{activeGame.name}</span>
                {catMeta && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
                    <span className="text-[#ffc20a] font-bold">{catMeta.label}</span>
                  </>
                )}
              </>
            ) : (
              <span className="text-[#ffc20a] font-bold">
                {catMeta ? `${catMeta.label} Offers` : "All Marketplace Offers"}
              </span>
            )}
          </nav>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {activeGame && (
                <img
                  src={activeGame.coverImage}
                  alt={activeGame.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-white/15 shadow-xl shrink-0"
                />
              )}
              <div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
                  {activeGame
                    ? `${activeGame.name} ${catMeta?.label ?? ""}`
                    : selectedCategory !== "all"
                      ? `Buy & Sell ${getCategoryMeta(selectedCategory).label}`
                      : "Browse All Gaming Offers"}
                </h1>
                <p className="text-sm text-zinc-300 mt-1 max-w-2xl">
                  {activeGame
                    ? activeGame.tagline
                    : "Verified sellers, instant auto-delivery, and 100% TradeShield™ escrow protection across all titles."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-start md:self-center">
              <div className="px-3.5 py-2 rounded-xl bg-[#161923]/90 border border-[#00c853]/35 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#00c853]" />
                <span className="text-xs font-bold text-emerald-200 whitespace-nowrap">
                  TradeShield™ Insured
                </span>
              </div>
              <Link
                href="/sell"
                className="px-4 py-2 rounded-xl bg-[#ffc20a]/15 border border-[#ffc20a]/45 text-[#ffc20a] hover:bg-[#ffc20a] hover:text-[#0f1014] text-xs font-extrabold whitespace-nowrap transition"
              >
                + Sell {activeGame ? activeGame.shortName : "Offer"}
              </Link>
            </div>
          </div>

          {/* Category Switcher Tabs */}
          {activeGame ? (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
              {activeGame.supportedCategories.map((cSlug) => {
                const meta = getCategoryMeta(cSlug);
                const count = activeGame.categoryCounts[cSlug] ?? 0;
                const active = selectedCategory === cSlug;
                return (
                  <Link
                    key={cSlug}
                    href={`/games/${activeGame.slug}/${cSlug}`}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap border transition ${
                      active
                        ? "bg-[#ffc20a] text-[#0f1014] border-[#ffc20a] shadow"
                        : "bg-[#161923]/90 text-zinc-300 border-[#262a37] hover:border-[#ffc20a]/50 hover:text-white"
                    }`}
                  >
                    <CategoryIcon slug={cSlug} className="w-3.5 h-3.5" />
                    <span>{meta.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                        active
                          ? "bg-black/20 text-[#0f1014]"
                          : "bg-[#101218] text-zinc-400"
                      }`}
                    >
                      {count}
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
              <button
                type="button"
                onClick={() => {
                  setHasInteracted(true);
                  setSelectedCategory("all");
                  router.replace("/browse", { scroll: false });
                }}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap border transition cursor-pointer ${
                  selectedCategory === "all"
                    ? "bg-[#ffc20a] text-[#0f1014] border-[#ffc20a]"
                    : "bg-[#161923] text-zinc-300 border-[#262a37] hover:text-white"
                }`}
              >
                All Categories
              </button>
              {CATEGORIES.map((c) => {
                const active = selectedCategory === c.slug;
                return (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => {
                      setHasInteracted(true);
                      setSelectedCategory(c.slug);
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                      active
                        ? "bg-[#ffc20a] text-[#0f1014] border-[#ffc20a]"
                        : "bg-[#161923] text-zinc-300 border-[#262a37] hover:border-zinc-500 hover:text-white"
                    }`}
                  >
                    <CategoryIcon slug={c.slug} className="w-3.5 h-3.5" />
                    {c.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* BODY */}
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-7 space-y-6">
        {/* CURRENCY / TOP-UP LIVE CALCULATOR BAR (Signature Eldorado UX) */}
        {isCurrencyMode && (
          <div className="rounded-2xl bg-gradient-to-r from-[#1e1b10] via-[#171923] to-[#161821] border border-[#ffc20a]/40 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#ffc20a] text-[#0f1014] flex items-center justify-center shrink-0">
                <Calculator className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-white">
                  Instant {activeGame?.shortName} Price Calculator
                </h2>
                <p className="text-xs text-zinc-400">
                  Choose quantity ({activeGame?.currencyUnit}) to calculate live seller totals instantly.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center rounded-xl bg-[#0f1014] border border-[#32374a] focus-within:border-[#ffc20a] px-3 py-1.5">
                <input
                  type="number"
                  min={1}
                  max={50000}
                  value={desiredQty}
                  onChange={(e) =>
                    setDesiredQty(Math.max(1, parseInt(e.target.value, 10) || 1))
                  }
                  className="w-20 bg-transparent text-sm font-extrabold text-white tabular-nums focus:outline-none"
                />
                <span className="text-xs font-bold text-[#ffc20a] whitespace-nowrap">
                  × {items[0]?.unitLabel ?? activeGame?.currencyUnit}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {qtyPresets.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setDesiredQty(p)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border tabular-nums transition cursor-pointer ${
                      desiredQty === p
                        ? "bg-[#ffc20a]/20 border-[#ffc20a] text-[#ffc20a]"
                        : "bg-[#12141c] border-[#2a2e3d] text-zinc-300 hover:border-zinc-500"
                    }`}
                  >
                    {p.toLocaleString()}
                  </button>
                ))}
              </div>

              {lowestUnitPrice !== null && (
                <div className="pl-2 border-l border-[#2a2e3d] text-xs tabular-nums">
                  <span className="text-zinc-400 block text-[10px] uppercase font-bold">
                    Est. Best Total
                  </span>
                  <span className="text-base font-extrabold text-[#00c853]">
                    {formatMoney(lowestUnitPrice * desiredQty, currency)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* FILTER TOOLBAR */}
        <div className="rounded-2xl bg-[#161821] border border-[#262a37] p-4 space-y-3.5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Keyword Search */}
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={q}
                onChange={(e) => {
                  setHasInteracted(true);
                  setQ(e.target.value);
                }}
                placeholder={`Filter ${activeGame ? activeGame.shortName : "all"} offers (skins, rank, seller)...`}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#0f1014] border border-[#2a2e3d] text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#ffc20a]"
              />
            </div>

            {/* Game Selector (shown on /browse) */}
            {!activeGame && (
              <div className="md:col-span-2">
                <select
                  value={selectedGameSlug}
                  onChange={(e) => {
                    setHasInteracted(true);
                    setSelectedGameSlug(e.target.value);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0f1014] border border-[#2a2e3d] text-xs sm:text-sm text-white focus:outline-none focus:border-[#ffc20a]"
                >
                  <option value="all">All Games</option>
                  {allGames.map((g) => (
                    <option key={g.id} value={g.slug}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Server/Region */}
            <div className={activeGame ? "md:col-span-2" : "md:col-span-2"}>
              <select
                value={server}
                onChange={(e) => {
                  setHasInteracted(true);
                  setServer(e.target.value);
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0f1014] border border-[#2a2e3d] text-xs sm:text-sm text-white focus:outline-none focus:border-[#ffc20a]"
              >
                <option value="all">All Servers</option>
                {servers.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Platform */}
            <div className="md:col-span-2">
              <select
                value={platform}
                onChange={(e) => {
                  setHasInteracted(true);
                  setPlatform(e.target.value);
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0f1014] border border-[#2a2e3d] text-xs sm:text-sm text-white focus:outline-none focus:border-[#ffc20a]"
              >
                <option value="all">All Platforms</option>
                {platforms.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            {activeGame && (
              <div className="md:col-span-2 flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={minPrice}
                  onChange={(e) => {
                    setHasInteracted(true);
                    setMinPrice(e.target.value);
                  }}
                  placeholder="Min $"
                  className="w-full px-2.5 py-2.5 rounded-xl bg-[#0f1014] border border-[#2a2e3d] text-xs text-white placeholder:text-zinc-500 tabular-nums focus:outline-none focus:border-[#ffc20a]"
                />
                <span className="text-zinc-600">-</span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={maxPrice}
                  onChange={(e) => {
                    setHasInteracted(true);
                    setMaxPrice(e.target.value);
                  }}
                  placeholder="Max $"
                  className="w-full px-2.5 py-2.5 rounded-xl bg-[#0f1014] border border-[#2a2e3d] text-xs text-white placeholder:text-zinc-500 tabular-nums focus:outline-none focus:border-[#ffc20a]"
                />
              </div>
            )}

            {/* Sort */}
            <div className="md:col-span-2">
              <select
                value={sort}
                onChange={(e) => {
                  setHasInteracted(true);
                  setSort(e.target.value);
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0f1014] border border-[#2a2e3d] text-xs sm:text-sm text-white font-semibold focus:outline-none focus:border-[#ffc20a]"
              >
                <option value="recommended">Recommended</option>
                <option value="price_asc">Lowest Price</option>
                <option value="price_desc">Highest Price</option>
                <option value="delivery_asc">Fastest Delivery</option>
                <option value="rating_desc">Top Rated Seller</option>
                <option value="newest">Newest Listed</option>
              </select>
            </div>
          </div>

          {/* Toggle Pills + Results Count */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#232735]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-zinc-500 mr-1">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Quick:
              </span>
              <button
                type="button"
                onClick={() => {
                  setHasInteracted(true);
                  setInstantOnly((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  instantOnly
                    ? "bg-[#ffc20a]/20 border-[#ffc20a] text-[#ffc20a]"
                    : "bg-[#101218] border-[#2a2e3d] text-zinc-300 hover:border-zinc-500"
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Instant Delivery
              </button>
              <button
                type="button"
                onClick={() => {
                  setHasInteracted(true);
                  setOnlineOnly((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  onlineOnly
                    ? "bg-[#00c853]/20 border-[#00c853] text-[#00c853]"
                    : "bg-[#101218] border-[#2a2e3d] text-zinc-300 hover:border-zinc-500"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#00c853]" />
                Online Sellers Only
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold text-zinc-400 hover:text-white transition cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-zinc-400 tabular-nums">
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ffc20a]" />}
              <span>
                Showing <strong className="text-white">{displayedItems.length}</strong>{" "}
                verified offer{displayedItems.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </div>

        {/* RESULTS */}
        {displayedItems.length === 0 ? (
          <div className="rounded-3xl bg-[#161821] border border-[#262a37] p-12 text-center space-y-4">
            <span className="w-14 h-14 mx-auto rounded-2xl bg-[#ffc20a]/12 text-[#ffc20a] flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </span>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-white">
                No offers matched your exact filters
              </h3>
              <p className="text-sm text-zinc-400 max-w-md mx-auto">
                Try clearing a server or instant-delivery filter, or be the first seller to post an offer in this category!
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-5 py-2.5 rounded-xl bg-[#232735] hover:bg-[#2c3142] text-white text-xs font-bold transition"
                >
                  Clear All Filters
                </button>
              )}
              <Link
                href="/sell"
                className="px-5 py-2.5 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-xs font-extrabold transition"
              >
                Create Listing
              </Link>
            </div>
          </div>
        ) : isCurrencyMode ? (
          <div className="space-y-3">
            {displayedItems.map((offer, idx) => (
              <CurrencyOfferRow
                key={offer.id}
                offer={offer}
                desiredQuantity={desiredQty}
                isRecommended={idx === 0}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayedItems.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
