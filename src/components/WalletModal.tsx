"use client";

import React, { useEffect, useState } from "react";
import { useApp } from "./AppProvider";
import { formatMoney, timeAgo } from "@/lib/constants";
import {
  X,
  Wallet,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  Loader2,
  CreditCard,
} from "lucide-react";

type TxRow = {
  id: string;
  type: string;
  amount: string;
  description: string;
  createdAt: string;
};

const PRESETS = [25, 50, 100, 250, 500];

export function WalletModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, currency, refreshUser, showToast } = useApp();
  const [tab, setTab] = useState<"deposit" | "withdrawal">("deposit");
  const [amount, setAmount] = useState("100");
  const [method, setMethod] = useState("Visa •••• 4242");
  const [loading, setLoading] = useState(false);
  const [txs, setTxs] = useState<TxRow[]>([]);
  const [loadingTx, setLoadingTx] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/wallet", { cache: "no-store" });
        const data = res.ok ? await res.json() : null;
        if (active && data?.transactions) setTxs(data.transactions);
      } finally {
        if (active) setLoadingTx(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [open, user]);

  if (!open || !user) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!Number.isFinite(num) || num < 5 || num > 10000) {
      showToast("Enter an amount between $5.00 and $10,000.00", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: tab, amount: num, method }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Wallet update failed", "error");
      } else {
        setTxs(data.transactions ?? []);
        await refreshUser();
        showToast(
          tab === "deposit"
            ? `Added $${num.toFixed(2)} to your Eldora Wallet!`
            : `Withdrawal of $${num.toFixed(2)} initiated!`,
          "success"
        );
      }
    } catch {
      showToast("Network error updating wallet", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#2a2e3d] bg-[#161820] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262a37] bg-[#12141b]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#ffc20a]/15 text-[#ffc20a] flex items-center justify-center">
              <Wallet className="w-4.5 h-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-white leading-tight">
                Eldora Wallet
              </h2>
              <p className="text-xs text-zinc-400">
                0% deposit fee · Instant TradeShield™ checkout
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-[#222532]"
            aria-label="Close wallet"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Balance Summary */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#101218] border border-[#262a37] p-3.5">
              <p className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
                Available Balance
              </p>
              <p className="text-2xl font-extrabold text-[#ffc20a] tabular-nums mt-1">
                {formatMoney(user.walletBalance, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-[#101218] border border-[#262a37] p-3.5">
              <p className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00c853]" />
                In Escrow
              </p>
              <p className="text-2xl font-extrabold text-white tabular-nums mt-1">
                {formatMoney(user.escrowBalance, currency)}
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#101218] border border-[#262a37]">
            <button
              type="button"
              onClick={() => setTab("deposit")}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                tab === "deposit"
                  ? "bg-[#ffc20a] text-[#0f1014]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Add Funds (Top Up)
            </button>
            <button
              type="button"
              onClick={() => setTab("withdrawal")}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                tab === "withdrawal"
                  ? "bg-[#ffc20a] text-[#0f1014]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Withdraw Payout
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === "deposit" && (
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setAmount(String(p))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition tabular-nums ${
                      amount === String(p)
                        ? "border-[#ffc20a] bg-[#ffc20a]/15 text-[#ffc20a]"
                        : "border-[#2a2e3d] bg-[#191b23] text-zinc-300 hover:border-zinc-500"
                    }`}
                  >
                    +${p}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Amount (USD)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 font-bold text-sm">
                    $
                  </span>
                  <input
                    type="number"
                    min={5}
                    max={10000}
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full pl-7 pr-3 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] text-white text-sm font-semibold tabular-nums focus:outline-none focus:border-[#ffc20a]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  {tab === "deposit" ? "Payment Method" : "Payout Destination"}
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] text-white text-sm focus:outline-none focus:border-[#ffc20a]"
                  >
                    <option value="Visa •••• 4242">Visa •••• 4242</option>
                    <option value="Apple Pay Instant">Apple Pay Instant</option>
                    <option value="USDT (TRC-20)">USDT (TRC-20)</option>
                    <option value="Bank SEPA / ACH">Bank SEPA / ACH</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] font-extrabold text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              {tab === "deposit"
                ? `Deposit $${(parseFloat(amount) || 0).toFixed(2)} Instantly`
                : `Withdraw $${(parseFloat(amount) || 0).toFixed(2)}`}
            </button>
          </form>

          {/* Recent History */}
          <div>
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2.5">
              Recent Activity
            </h3>
            {loadingTx ? (
              <div className="py-6 text-center text-xs text-zinc-500">
                Loading transactions...
              </div>
            ) : txs.length === 0 ? (
              <div className="py-6 text-center text-xs text-zinc-500 rounded-xl bg-[#101218] border border-[#262a37]">
                No wallet transactions yet.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {txs.map((tx) => {
                  const val = parseFloat(tx.amount);
                  const isPos = val >= 0;
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-[#101218] border border-[#222634] px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            isPos
                              ? "bg-emerald-500/15 text-[#00c853]"
                              : "bg-zinc-700/40 text-zinc-300"
                          }`}
                        >
                          {isPos ? (
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-zinc-200 truncate">
                            {tx.description}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            {timeAgo(tx.createdAt)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold tabular-nums shrink-0 ${
                          isPos ? "text-[#00c853]" : "text-zinc-200"
                        }`}
                      >
                        {isPos ? "+" : "-"}
                        {formatMoney(Math.abs(val), currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
