"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { BrandLogo } from "./BrandLogo";
import { CategoryIcon } from "./CategoryIcon";
import { SellerAvatar } from "./TrustStars";
import { WalletModal } from "./WalletModal";
import { useApp } from "./AppProvider";
import {
  CATEGORIES,
  CURRENCY_CONFIG,
  formatMoney,
  type DisplayCurrency,
} from "@/lib/constants";
import type { ListingCardData } from "@/lib/queries";
import {
  Search,
  ChevronDown,
  ShoppingBag,
  Wallet,
  PlusCircle,
  LogOut,
  Store,
  ShieldCheck,
  Menu,
  X,
  ArrowRight,
  Zap,
  Globe,
} from "lucide-react";

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, activeOrderCount, games, currency, setCurrency, refreshUser, showToast } =
    useApp();

  const [megaOpen, setMegaOpen] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<ListingCardData[]>([]);
  const [searching, setSearching] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);

  const navRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close menus on route change
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setMegaOpen(null);
    setSearchOpen(false);
    setUserMenuOpen(false);
    setCurrencyOpen(false);
    setMobileOpen(false);
  }

  // Outside click handler
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMegaOpen(null);
        setSearchOpen(false);
        setUserMenuOpen(false);
        setCurrencyOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Debounced live search
  useEffect(() => {
    const trimmed = searchTerm.trim();
    let active = true;
    if (trimmed.length < 2) {
      const clearTimer = setTimeout(() => {
        if (active) {
          setSearchResults([]);
          setSearching(false);
        }
      }, 0);
      return () => {
        active = false;
        clearTimeout(clearTimer);
      };
    }
    const timer = setTimeout(async () => {
      if (active) setSearching(true);
      try {
        const res = await fetch(
          `/api/listings?q=${encodeURIComponent(trimmed)}&limit=6`
        );
        if (res.ok && active) {
          const data = await res.json();
          setSearchResults(data.listings ?? []);
        }
      } catch {
        // ignore
      } finally {
        if (active) setSearching(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchTerm]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    setUserMenuOpen(false);
    showToast("Signed out safely.", "info");
    router.push("/");
    router.refresh();
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) {
      router.push("/browse");
    } else {
      router.push(`/browse?q=${encodeURIComponent(q)}`);
    }
    setSearchOpen(false);
  }

  const activeCategory = megaOpen ?? "currency";
  const megaGames = games.filter((g) =>
    g.supportedCategories?.includes(activeCategory)
  );
  const matchingGames = searchTerm.trim()
    ? games
        .filter(
          (g) =>
            g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            g.shortName.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .slice(0, 4)
    : [];

  return (
    <>
      <header
        ref={navRef}
        className="sticky top-0 z-50 bg-[#12141b]/95 backdrop-blur-md border-b border-[#232735]"
      >
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Left: Brand Logo + Categories */}
          <div className="flex items-center gap-4 xl:gap-6 min-w-0">
            <Link href="/" className="shrink-0 focus:outline-none">
              <BrandLogo size="md" />
            </Link>

            {/* Desktop Category Bar */}
            <nav
              className="hidden lg:flex items-center gap-0.5"
              aria-label="Marketplace categories"
            >
              {CATEGORIES.map((cat) => {
                const isOpen = megaOpen === cat.slug;
                const isActivePath = pathname.includes(`/${cat.slug}`);
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => setMegaOpen(isOpen ? null : cat.slug)}
                    onMouseEnter={() => {
                      if (megaOpen) setMegaOpen(cat.slug);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition ${
                      isOpen || isActivePath
                        ? "bg-[#ffc20a]/12 text-[#ffc20a]"
                        : "text-zinc-300 hover:text-white hover:bg-[#1d202b]"
                    }`}
                  >
                    <CategoryIcon
                      slug={cat.slug}
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isOpen || isActivePath ? "text-[#ffc20a]" : "text-zinc-400"
                      }`}
                    />
                    <span>{cat.shortLabel}</span>
                    <ChevronDown
                      className={`w-3 h-3 text-zinc-500 transition-transform ${
                        isOpen ? "rotate-180 text-[#ffc20a]" : ""
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Search, Currency, Sell, Auth/Account */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Live Search */}
            <div className="relative hidden md:block">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onFocus={() => {
                    setSearchOpen(true);
                    setMegaOpen(null);
                  }}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search games or offers..."
                  className="w-40 xl:w-56 pl-8 pr-3 py-1.5 rounded-full bg-[#0f1014] border border-[#2a2e3d] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#ffc20a] focus:w-64 transition-all"
                />
              </form>

              {/* Search Dropdown */}
              {searchOpen && (searchTerm.trim().length >= 1) && (
                <div className="absolute right-0 mt-2 w-[380px] rounded-2xl border border-[#2a2e3d] bg-[#161820] shadow-2xl overflow-hidden z-50">
                  {matchingGames.length > 0 && (
                    <div className="p-2.5 border-b border-[#232735]">
                      <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        Games
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {matchingGames.map((g) => (
                          <Link
                            key={g.id}
                            href={`/games/${g.slug}/${g.supportedCategories[0] ?? "accounts"}`}
                            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-[#20232f] transition"
                          >
                            <img
                              src={g.coverImage}
                              alt={g.name}
                              className="w-8 h-8 rounded-md object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {g.shortName}
                              </p>
                              <p className="text-[10px] text-zinc-400">
                                {g.activeOfferCount} offers
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-2.5 max-h-72 overflow-y-auto">
                    <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Matching Offers
                    </p>
                    {searching ? (
                      <p className="px-2 py-4 text-xs text-zinc-400 text-center">
                        Searching marketplace...
                      </p>
                    ) : searchResults.length === 0 ? (
                      <p className="px-2 py-4 text-xs text-zinc-500 text-center">
                        No direct offer match for &ldquo;{searchTerm}&rdquo;.
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {searchResults.map((item) => (
                          <Link
                            key={item.id}
                            href={`/offers/${item.id}`}
                            className="flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-[#20232f] transition"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={item.gameCoverImage}
                                alt={item.gameName}
                                className="w-9 h-9 rounded-lg object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                                  <span>{item.gameShortName}</span>
                                  <span>·</span>
                                  <span className="capitalize">{item.category}</span>
                                  {item.deliveryType === "instant" && (
                                    <Zap className="w-3 h-3 text-[#ffc20a]" />
                                  )}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-extrabold text-[#ffc20a] tabular-nums shrink-0">
                              {formatMoney(item.price, currency, {
                                unitMode: item.category === "currency",
                              })}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full px-4 py-2.5 bg-[#12141b] border-t border-[#232735] text-xs font-bold text-[#ffc20a] hover:bg-[#1a1d28] flex items-center justify-center gap-1.5"
                  >
                    See all results for &ldquo;{searchTerm}&rdquo;
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Currency Switcher */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setCurrencyOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-zinc-300 hover:text-white hover:bg-[#1d202b] border border-transparent hover:border-[#2a2e3d] whitespace-nowrap shrink-0 transition"
                aria-label="Change display currency"
              >
                <Globe className="w-3.5 h-3.5 text-zinc-400" />
                <span>{currency}</span>
              </button>
              {currencyOpen && (
                <div className="absolute right-0 mt-2 w-28 rounded-xl border border-[#2a2e3d] bg-[#161820] shadow-xl p-1 z-50">
                  {(Object.keys(CURRENCY_CONFIG) as DisplayCurrency[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setCurrency(c);
                        setCurrencyOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between ${
                        currency === c
                          ? "bg-[#ffc20a]/15 text-[#ffc20a]"
                          : "text-zinc-300 hover:bg-[#20232f]"
                      }`}
                    >
                      <span>{c}</span>
                      <span className="text-zinc-400">{CURRENCY_CONFIG[c].symbol}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sell CTA */}
            <Link
              href="/sell"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#ffc20a]/40 bg-[#ffc20a]/8 hover:bg-[#ffc20a]/18 text-[#ffc20a] text-xs font-bold whitespace-nowrap shrink-0 transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Sell</span>
            </Link>

            {user ? (
              <>
                {/* Wallet Pill */}
                <button
                  type="button"
                  onClick={() => setWalletOpen(true)}
                  className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#191b23] border border-[#2a2e3d] hover:border-[#ffc20a]/50 text-xs font-bold text-white tabular-nums whitespace-nowrap shrink-0 transition"
                  title="Open Eldora Wallet"
                >
                  <Wallet className="w-3.5 h-3.5 text-[#ffc20a]" />
                  <span>{formatMoney(user.walletBalance, currency)}</span>
                </button>

                {/* Orders Icon */}
                <Link
                  href="/orders"
                  className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#191b23] border border-[#2a2e3d] hover:border-[#ffc20a]/50 text-zinc-200 hover:text-white shrink-0 transition"
                  title="My Orders & Escrow"
                  aria-label="Orders"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {activeOrderCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ffc20a] text-[#0f1014] text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow">
                      {activeOrderCount}
                    </span>
                  )}
                </Link>

                {/* User Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((v) => !v)}
                    className="inline-flex items-center gap-2 pl-1 pr-2 py-1 rounded-full bg-[#191b23] border border-[#2a2e3d] hover:border-zinc-500 transition shrink-0"
                  >
                    <SellerAvatar
                      username={user.username}
                      color={user.avatarColor}
                      isOnline={user.isOnline}
                      size="xs"
                    />
                    <span className="hidden sm:inline text-xs font-bold text-white max-w-[90px] truncate">
                      {user.username}
                    </span>
                    <ChevronDown className="w-3 h-3 text-zinc-400" />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#2a2e3d] bg-[#161820] shadow-2xl overflow-hidden z-50">
                      <div className="p-3.5 bg-[#12141b] border-b border-[#232735]">
                        <div className="flex items-center gap-2.5">
                          <SellerAvatar
                            username={user.username}
                            color={user.avatarColor}
                            isOnline={user.isOnline}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">
                              {user.username}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              {user.email}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setUserMenuOpen(false);
                            setWalletOpen(true);
                          }}
                          className="mt-3 w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#191b23] border border-[#2a2e3d] hover:border-[#ffc20a]/50 transition"
                        >
                          <span className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                            <Wallet className="w-3.5 h-3.5 text-[#ffc20a]" />
                            Wallet
                          </span>
                          <span className="text-xs font-extrabold text-[#ffc20a] tabular-nums">
                            {formatMoney(user.walletBalance, currency)}
                          </span>
                        </button>
                      </div>

                      <div className="p-1.5 space-y-0.5">
                        <Link
                          href="/orders"
                          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:bg-[#20232f]"
                        >
                          <span className="flex items-center gap-2">
                            <ShoppingBag className="w-3.5 h-3.5 text-zinc-400" />
                            Orders & Escrow
                          </span>
                          {activeOrderCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#ffc20a]/20 text-[#ffc20a] text-[10px] font-bold">
                              {activeOrderCount} active
                            </span>
                          )}
                        </Link>
                        <Link
                          href="/sell"
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:bg-[#20232f]"
                        >
                          <Store className="w-3.5 h-3.5 text-zinc-400" />
                          Seller Center
                        </Link>
                        <Link
                          href={`/sellers/${encodeURIComponent(user.username)}`}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:bg-[#20232f]"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-[#00c853]" />
                          Public Profile
                        </Link>
                      </div>

                      <div className="p-1.5 border-t border-[#232735]">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Log out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-xs font-extrabold whitespace-nowrap shrink-0 transition shadow-[0_0_20px_-6px_rgba(255,194,10,0.5)]"
              >
                Log in
              </Link>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#191b23] border border-[#2a2e3d] text-zinc-200"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu Dropdown */}
        {megaOpen && (
          <div
            onMouseLeave={() => setMegaOpen(null)}
            className="hidden lg:block border-t border-[#232735] bg-[#14161e] shadow-2xl"
          >
            <div className="max-w-[1360px] mx-auto px-6 py-5 grid grid-cols-12 gap-6">
              {/* Left Category Rail */}
              <div className="col-span-3 space-y-1 border-r border-[#232735] pr-4">
                <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Browse Categories
                </p>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    onMouseEnter={() => setMegaOpen(cat.slug)}
                    onClick={() => router.push(`/browse?category=${cat.slug}`)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition ${
                      activeCategory === cat.slug
                        ? "bg-[#ffc20a]/15 text-[#ffc20a]"
                        : "text-zinc-300 hover:bg-[#1c1f2b] hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-sm font-bold">
                      <CategoryIcon slug={cat.slug} className="w-4 h-4" />
                      {cat.label}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                  </button>
                ))}
              </div>

              {/* Right Popular Games Grid */}
              <div className="col-span-9">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-white capitalize">
                      Popular {CATEGORIES.find((c) => c.slug === activeCategory)?.label} Games
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {CATEGORIES.find((c) => c.slug === activeCategory)?.description}
                    </p>
                  </div>
                  <Link
                    href={`/browse?category=${activeCategory}`}
                    className="text-xs font-bold text-[#ffc20a] hover:underline flex items-center gap-1"
                  >
                    View all offers
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {megaGames.map((g) => (
                    <Link
                      key={g.id}
                      href={`/games/${g.slug}/${activeCategory}`}
                      className="group flex items-center gap-3 p-2.5 rounded-xl bg-[#191c26] border border-[#262a37] hover:border-[#ffc20a]/50 hover:bg-[#202431] transition"
                    >
                      <img
                        src={g.coverImage}
                        alt={g.name}
                        className="w-12 h-12 rounded-lg object-cover shrink-0 group-hover:scale-105 transition-transform"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-white truncate group-hover:text-[#ffc20a] transition">
                          {g.name}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {g.categoryCounts[activeCategory] ?? 0} live offer
                          {(g.categoryCounts[activeCategory] ?? 0) === 1 ? "" : "s"}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#232735] bg-[#14161e] px-4 py-4 space-y-4">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search games, gold, skins, accounts..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0f1014] border border-[#2a2e3d] text-sm text-white focus:outline-none focus:border-[#ffc20a]"
              />
            </form>

            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/browse?category=${cat.slug}`}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#191b23] border border-[#262a37] text-xs font-bold text-zinc-200 hover:border-[#ffc20a]/50"
                >
                  <CategoryIcon slug={cat.slug} className="w-4 h-4 text-[#ffc20a]" />
                  {cat.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[#232735]">
              <Link
                href="/sell"
                className="flex-1 py-2.5 rounded-xl bg-[#ffc20a]/15 border border-[#ffc20a]/40 text-[#ffc20a] text-xs font-bold text-center"
              >
                Start Selling
              </Link>
              <Link
                href="/orders"
                className="flex-1 py-2.5 rounded-xl bg-[#191b23] border border-[#2a2e3d] text-white text-xs font-bold text-center"
              >
                My Orders
              </Link>
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setWalletOpen(true);
                  }}
                  className="px-3 py-2.5 rounded-xl bg-[#191b23] border border-[#2a2e3d] text-[#ffc20a] text-xs font-bold tabular-nums"
                >
                  {formatMoney(user.walletBalance, currency)}
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <WalletModal open={walletOpen} onClose={() => setWalletOpen(false)} />
    </>
  );
}
