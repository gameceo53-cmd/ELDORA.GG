"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "./BrandLogo";
import { useApp } from "./AppProvider";
import {
  ShieldCheck,
  Loader2,
  Mail,
  Lock,
  User,
  Zap,
  Store,
  ShoppingBag,
  AlertCircle,
} from "lucide-react";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const { refreshUser, showToast } = useApp();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitCredentials(payload: Record<string, string>, endpoint: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      await refreshUser();
      showToast(
        mode === "login"
          ? `Welcome back, ${data.user.username}!`
          : `Welcome to Eldora, ${data.user.username}! $500 demo wallet credited.`,
        "success"
      );
      router.push(nextUrl.startsWith("/") ? nextUrl : "/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "login") {
      submitCredentials({ identifier: email, password }, "/api/auth/login");
    } else {
      submitCredentials(
        { username, email, password, role },
        "/api/auth/register"
      );
    }
  }

  function quickDemoLogin(demoEmail: string) {
    submitCredentials(
      { identifier: demoEmail, password: "demo1234" },
      "/api/auth/login"
    );
  }

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <Link href="/" className="inline-block">
            <BrandLogo size="lg" />
          </Link>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            {mode === "login"
              ? "Sign in to your account"
              : "Create your Eldora account"}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            {mode === "login"
              ? "Access TradeShield™ escrow orders, live seller chat & your wallet."
              : "Join thousands of gamers. New accounts receive $500 demo wallet balance."}
          </p>
        </div>

        {/* 1-Click Demo Switcher */}
        <div className="rounded-2xl bg-[#161923] border border-[#ffc20a]/30 p-4 space-y-2.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#ffc20a] flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 fill-current" />
            Instant 1-Click Demo Access
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => quickDemoLogin("buyer@eldora.gg")}
              className="flex flex-col items-start p-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] hover:border-[#ffc20a] text-left transition cursor-pointer disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
                <ShoppingBag className="w-3.5 h-3.5 text-sky-400" />
                NovaBuyer
              </span>
              <span className="text-[10px] text-zinc-400 mt-0.5">
                Buyer · $1,250 wallet
              </span>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => quickDemoLogin("seller@eldora.gg")}
              className="flex flex-col items-start p-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] hover:border-[#ffc20a] text-left transition cursor-pointer disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
                <Store className="w-3.5 h-3.5 text-[#ffc20a]" />
                GoldVaultGG
              </span>
              <span className="text-[10px] text-zinc-400 mt-0.5">
                Lv.99 Verified Seller
              </span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-[#161821] border border-[#262a37] p-6 sm:p-7 space-y-4 shadow-2xl"
        >
          {mode === "register" && (
            <>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#101218] border border-[#262a37]">
                <button
                  type="button"
                  onClick={() => setRole("buyer")}
                  className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    role === "buyer"
                      ? "bg-[#ffc20a] text-[#0f1014]"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  I want to Buy
                </button>
                <button
                  type="button"
                  onClick={() => setRole("seller")}
                  className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    role === "seller"
                      ? "bg-[#ffc20a] text-[#0f1014]"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  I want to Sell
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                  Gamer Tag / Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={28}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. ShadowBlade99"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-zinc-300 mb-1.5">
              {mode === "login" ? "Email or Username" : "Email Address"}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={mode === "login" ? "text" : "email"}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  mode === "login" ? "buyer@eldora.gg or NovaBuyer" : "you@example.com"
                }
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-sm font-extrabold transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "login" ? "Log In" : "Create Free Account"}
          </button>

          <p className="text-center text-xs text-zinc-400 pt-1">
            {mode === "login" ? (
              <>
                New to Eldora?{" "}
                <Link
                  href={`/register${nextUrl !== "/" ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}
                  className="text-[#ffc20a] font-bold hover:underline"
                >
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <Link
                  href={`/login${nextUrl !== "/" ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}
                  className="text-[#ffc20a] font-bold hover:underline"
                >
                  Sign in
                </Link>
              </>
            )}
          </p>
        </form>

        <p className="text-center text-[11px] text-zinc-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#00c853]" />
          Secured by TradeShield™ 256-bit escrow sessions
        </p>
      </div>
    </div>
  );
}
