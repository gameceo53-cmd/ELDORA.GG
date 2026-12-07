"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Headphones,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  Zap,
  RefreshCw,
} from "lucide-react";

const FAQS = [
  {
    q: "How does TradeShield™ Escrow protect my payment?",
    a: "When you purchase any currency, account, item, top-up, or boost on Eldora, your money is locked inside our encrypted escrow vault. The seller sees that you paid and delivers your item, but cannot withdraw a single cent until you inspect and click 'Confirm Delivery'.",
  },
  {
    q: "What if the seller doesn't deliver on time or credentials don't match?",
    a: "If an order is still in escrow, you can cancel anytime for an instant refund back to your Eldora Wallet. Once marked delivered, if anything looks off, click 'Open Dispute' inside your Order Room to immediately freeze funds and bring in a 24/7 TradeShield specialist (15-minute average response).",
  },
  {
    q: "What does the 14–30 day free Account Insurance cover?",
    a: "Every account listing on Eldora includes 14 to 30 days of built-in TradeShield insurance against seller recall or undisclosed bans. Simply keep your order chat proof and our support team resolves verified claims with a replacement or full refund.",
  },
  {
    q: "How are sellers protected against fraudulent chargebacks?",
    a: "All buyer payments are pre-screened and locked before sellers trade in-game. When sellers follow delivery proof guidelines inside the Order Room, Eldora shoulders payment chargeback risk so legitimate traders keep 100% of their earned payouts.",
  },
];

export default function TradeShieldPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 space-y-14">
      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0e2017] via-[#151822] to-[#1a1810] border border-[#00c853]/35 p-8 sm:p-14 text-center space-y-5 relative overflow-hidden">
        <div className="absolute inset-x-0 -top-24 h-64 bg-[#00c853]/12 blur-3xl pointer-events-none" />
        <span className="relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00c853]/15 border border-[#00c853]/40 text-[#00c853] text-xs font-extrabold uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4" />
          100% Guaranteed Marketplace Security
        </span>
        <h1 className="relative text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          TradeShield™ Escrow Protection
        </h1>
        <p className="relative text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto leading-relaxed">
          Every single purchase and sale on Eldora.gg is backed by military-grade escrow locks,
          ID-verified sellers, encrypted order chat logs, and 24/7 human dispute specialists.
        </p>
        <div className="relative flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/browse"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-sm font-extrabold transition"
          >
            Shop Protected Offers
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/sell"
            className="px-6 py-3 rounded-xl bg-[#161821] border border-[#2c3142] hover:border-[#00c853]/50 text-white text-sm font-bold transition"
          >
            Sell Without Chargebacks
          </Link>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {
            icon: Lock,
            title: "Escrow Vault Lock",
            desc: "Your money stays safely held by Eldora until you confirm your gold, item, or full-access account works exactly as described.",
          },
          {
            icon: RefreshCw,
            title: "Instant Refund Guarantee",
            desc: "Cancel undelivered orders in 1 click for immediate wallet refunds — or get full reimbursement if a dispute rules in your favor.",
          },
          {
            icon: Zap,
            title: "ID-Verified Partner Sellers",
            desc: "Top sellers undergo government ID verification, maintain live public positive rating percentages, and deliver in under 5 minutes.",
          },
          {
            icon: Headphones,
            title: "24/7 Live Dispute Desk",
            desc: "Every Order Room chat log and delivery vault credential is timestamped so our gaming specialists settle issues fairly in minutes.",
          },
        ].map((p) => {
          const Icon = p.icon;
          return (
            <div
              key={p.title}
              className="rounded-2xl bg-[#161821] border border-[#262a37] p-6 flex items-start gap-4"
            >
              <span className="w-11 h-11 rounded-xl bg-[#00c853]/15 text-[#00c853] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </span>
              <div className="space-y-1.5">
                <h2 className="text-base font-extrabold text-white">{p.title}</h2>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {p.desc}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Buyer vs Seller Checklist */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-[#161821] border border-[#00c853]/30 p-6 space-y-4">
          <h3 className="text-lg font-extrabold text-[#00c853]">For Buyers</h3>
          <ul className="space-y-2.5 text-sm text-zinc-300">
            {[
              "Receive exactly what is described or 100% money back",
              "14 to 30 days of built-in account recovery warranty",
              "Only release funds after you verify login or in-game trade",
              "Never pressured to communicate off-platform",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#00c853] shrink-0 mt-0.5" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl bg-[#161821] border border-[#ffc20a]/30 p-6 space-y-4">
          <h3 className="text-lg font-extrabold text-[#ffc20a]">For Sellers</h3>
          <ul className="space-y-2.5 text-sm text-zinc-300">
            {[
              "Buyer funds are 100% verified before you deliver",
              "Automated protection against unauthorized chargebacks",
              "Instant wallet credit upon buyer delivery confirmation",
              "Zero listing fees and flexible instant payouts",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#ffc20a] shrink-0 mt-0.5" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold text-white">
          Frequently Asked Questions
        </h2>
        <div className="space-y-2.5">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl bg-[#161821] border border-[#262a37] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#1b1e2a] transition"
                >
                  <span className="text-sm font-bold text-white">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${
                      isOpen ? "rotate-180 text-[#ffc20a]" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-zinc-400 leading-relaxed border-t border-[#222634] pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
