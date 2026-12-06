import React from "react";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { TrustStars } from "./TrustStars";
import { ShieldCheck, Lock, Headphones } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[#222634] bg-[#0c0d11]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-[#1f2330]">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo size="md" />
            <p className="text-sm text-zinc-400 leading-relaxed max-w-sm">
              The next-generation player-to-player gaming marketplace. Buy and sell
              currency, stacked accounts, top-ups, rare items, and rank boosting
              under 100% <span className="text-white font-semibold">TradeShield™</span> escrow protection.
            </p>
            <div className="inline-flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#14161e] border border-[#232735]">
              <TrustStars rating={5} size="sm" />
              <div className="text-xs">
                <span className="font-extrabold text-white">4.8</span>
                <span className="text-zinc-400"> / 5 · 82,400+ reviews</span>
              </div>
            </div>
          </div>

          {/* Categories */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Categories
            </h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/browse?category=currency" className="hover:text-[#ffc20a] transition">
                  Game Currency
                </Link>
              </li>
              <li>
                <Link href="/browse?category=accounts" className="hover:text-[#ffc20a] transition">
                  Game Accounts
                </Link>
              </li>
              <li>
                <Link href="/browse?category=topups" className="hover:text-[#ffc20a] transition">
                  Instant Top Ups
                </Link>
              </li>
              <li>
                <Link href="/browse?category=items" className="hover:text-[#ffc20a] transition">
                  Items & Skins
                </Link>
              </li>
              <li>
                <Link href="/browse?category=boosting" className="hover:text-[#ffc20a] transition">
                  Rank Boosting
                </Link>
              </li>
              <li>
                <Link href="/browse?category=giftcards" className="hover:text-[#ffc20a] transition">
                  Gift Cards
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Games */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Popular Games
            </h4>
            <ul className="grid grid-cols-1 gap-2 text-sm text-zinc-400">
              <li>
                <Link href="/games/old-school-runescape/currency" className="hover:text-[#ffc20a] transition">
                  Old School RuneScape Gold
                </Link>
              </li>
              <li>
                <Link href="/games/valorant/accounts" className="hover:text-[#ffc20a] transition">
                  Valorant Accounts
                </Link>
              </li>
              <li>
                <Link href="/games/roblox/currency" className="hover:text-[#ffc20a] transition">
                  Roblox Robux & Items
                </Link>
              </li>
              <li>
                <Link href="/games/fortnite/accounts" className="hover:text-[#ffc20a] transition">
                  Fortnite OG Accounts
                </Link>
              </li>
              <li>
                <Link href="/games/world-of-warcraft/currency" className="hover:text-[#ffc20a] transition">
                  World of Warcraft Gold
                </Link>
              </li>
              <li>
                <Link href="/games/counter-strike-2/items" className="hover:text-[#ffc20a] transition">
                  Counter-Strike 2 Skins
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Platform */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Trust & Sellers
            </h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/tradeshield" className="hover:text-[#ffc20a] transition">
                  TradeShield™ Buyer Protection
                </Link>
              </li>
              <li>
                <Link href="/sell" className="hover:text-[#ffc20a] transition">
                  Start Selling on Eldora
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-[#ffc20a] transition">
                  Escrow Order Tracker
                </Link>
              </li>
              <li>
                <Link href="/sellers/GoldVaultGG" className="hover:text-[#ffc20a] transition">
                  Top Verified Storefronts
                </Link>
              </li>
              <li>
                <Link href="/browse" className="hover:text-[#ffc20a] transition">
                  All Marketplace Offers
                </Link>
              </li>
            </ul>
            <div className="pt-2 flex flex-col gap-1.5 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00c853]" />
                14–30 Day Account Insurance
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5 text-[#ffc20a]" />
                24/7 Live Dispute Specialists
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-sky-400" />
                256-Bit Encrypted Escrow Vault
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Payment Badges & Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-zinc-500">
            © {new Date().getFullYear()} Eldora.gg Marketplace. Independent player-to-player platform. All game trademarks belong to their respective owners.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {["VISA", "Mastercard", "Apple Pay", "Google Pay", "USDT", "Eldora Wallet"].map(
              (pm) => (
                <span
                  key={pm}
                  className="px-2.5 py-1 rounded-md bg-[#161820] border border-[#262a37] text-[10px] font-bold tracking-wide text-zinc-300"
                >
                  {pm}
                </span>
              )
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
