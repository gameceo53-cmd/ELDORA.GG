"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { DisplayCurrency } from "@/lib/constants";
import type { GameWithStats } from "@/lib/queries";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ClientUser = {
  id: string;
  username: string;
  email: string;
  role: string;
  avatarColor: string;
  bio: string | null;
  isOnline: boolean;
  isVerifiedSeller: boolean;
  sellerLevel: number;
  sellerRating: number;
  completedOrders: number;
  avgDeliveryMinutes: number;
  walletBalance: string;
  escrowBalance: string;
  createdAt: string;
};

type ToastItem = {
  id: string;
  message: string;
  tone: "success" | "error" | "info";
};

type AppContextValue = {
  user: ClientUser | null;
  activeOrderCount: number;
  games: GameWithStats[];
  currency: DisplayCurrency;
  setCurrency: (c: DisplayCurrency) => void;
  refreshUser: () => Promise<void>;
  setUserDirect: (u: ClientUser | null) => void;
  showToast: (message: string, tone?: "success" | "error" | "info") => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  initialUser,
  initialActiveOrders,
  initialGames,
}: {
  children: React.ReactNode;
  initialUser: ClientUser | null;
  initialActiveOrders: number;
  initialGames: GameWithStats[];
}) {
  const [user, setUser] = useState<ClientUser | null>(initialUser);
  const [activeOrderCount, setActiveOrderCount] = useState(initialActiveOrders);
  const [games, setGames] = useState<GameWithStats[]>(initialGames);
  const [currency, setCurrencyState] = useState<DisplayCurrency>("USD");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem("eldora_currency");
        if (saved === "USD" || saved === "EUR" || saved === "GBP") {
          setCurrencyState(saved);
        }
      } catch {
        // ignore storage failure
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (initialGames.length === 0) {
      fetch("/api/games")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.games) setGames(data.games);
        })
        .catch(() => {});
    }
  }, [initialGames.length]);

  const setCurrency = useCallback((c: DisplayCurrency) => {
    setCurrencyState(c);
    try {
      localStorage.setItem("eldora_currency", c);
    } catch {
      // ignore
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        setActiveOrderCount(data.activeOrderCount ?? 0);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  const showToast = useCallback(
    (message: string, tone: "success" | "error" | "info" = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  return (
    <AppContext.Provider
      value={{
        user,
        activeOrderCount,
        games,
        currency,
        setCurrency,
        refreshUser,
        setUserDirect: setUser,
        showToast,
      }}
    >
      {children}

      {/* Toast Portal */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
          aria-live="polite"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-md transition-all ${
                t.tone === "success"
                  ? "bg-[#152019]/95 border-emerald-500/40 text-emerald-100"
                  : t.tone === "error"
                    ? "bg-[#231419]/95 border-rose-500/40 text-rose-100"
                    : "bg-[#1c1f29]/95 border-[#ffc20a]/40 text-amber-50"
              }`}
            >
              {t.tone === "success" && (
                <CheckCircle2 className="w-4 h-4 text-[#00c853] shrink-0 mt-0.5" />
              )}
              {t.tone === "error" && (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              {t.tone === "info" && (
                <Info className="w-4 h-4 text-[#ffc20a] shrink-0 mt-0.5" />
              )}
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                onClick={() =>
                  setToasts((prev) => prev.filter((x) => x.id !== t.id))
                }
                className="text-zinc-400 hover:text-white shrink-0"
                aria-label="Close notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
