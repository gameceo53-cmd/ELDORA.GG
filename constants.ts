export const CATEGORIES = [
  {
    slug: "currency",
    label: "Currency",
    shortLabel: "Currency",
    description: "In-game gold, coins, Robux & cash delivered in minutes",
    iconName: "Coins",
    isStackable: true,
    defaultUnit: "1M Gold",
  },
  {
    slug: "accounts",
    label: "Accounts",
    shortLabel: "Accounts",
    description: "Ranked, OG skins & endgame accounts with full access",
    iconName: "ShieldCheck",
    isStackable: false,
    defaultUnit: "Account",
  },
  {
    slug: "topups",
    label: "Top Ups",
    shortLabel: "Top Ups",
    description: "Discounted VP, V-Bucks, Crystals & battle pass top-ups",
    iconName: "Zap",
    isStackable: true,
    defaultUnit: "Pack",
  },
  {
    slug: "items",
    label: "Items",
    shortLabel: "Items",
    description: "Rare weapons, mythic pets, CS2 knives & collectibles",
    iconName: "Sword",
    isStackable: false,
    defaultUnit: "Item",
  },
  {
    slug: "boosting",
    label: "Boosting",
    shortLabel: "Boosting",
    description: "Pro rank climbs, coaching, raid carries & placement games",
    iconName: "Trophy",
    isStackable: false,
    defaultUnit: "Boost",
  },
  {
    slug: "giftcards",
    label: "Gift Cards",
    shortLabel: "Gift Cards",
    description: "Instant-delivery digital codes for PC, console & mobile",
    iconName: "Gift",
    isStackable: true,
    defaultUnit: "Code",
  },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export const VALID_CATEGORIES = new Set<string>(CATEGORIES.map((c) => c.slug));

export function getCategoryMeta(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug) ?? CATEGORIES[0];
}

export type DisplayCurrency = "USD" | "EUR" | "GBP";

export const CURRENCY_CONFIG: Record<
  DisplayCurrency,
  { symbol: string; rate: number; label: string }
> = {
  USD: { symbol: "$", rate: 1, label: "USD $" },
  EUR: { symbol: "€", rate: 0.92, label: "EUR €" },
  GBP: { symbol: "£", rate: 0.79, label: "GBP £" },
};

export function formatMoney(
  amountUsd: number | string,
  currency: DisplayCurrency = "USD",
  options?: { unitMode?: boolean }
): string {
  const num = typeof amountUsd === "string" ? parseFloat(amountUsd) : amountUsd;
  if (!Number.isFinite(num)) return `${CURRENCY_CONFIG[currency].symbol}0.00`;
  const converted = num * CURRENCY_CONFIG[currency].rate;
  const sym = CURRENCY_CONFIG[currency].symbol;

  if (options?.unitMode && converted > 0 && converted < 1) {
    return `${sym}${converted.toFixed(4).replace(/0+$/, (m) => (m.length > 2 ? "00".slice(0, 4 - m.length) : ""))}`;
  }
  if (converted > 0 && converted < 1) {
    return `${sym}${converted.toFixed(3)}`;
  }
  return `${sym}${converted.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDeliveryEta(minutes: number, deliveryType: string): string {
  if (deliveryType === "instant" || minutes <= 5) {
    return "Instant";
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hrs = Math.round((minutes / 60) * 10) / 10;
  return `${hrs} hr${hrs === 1 ? "" : "s"}`;
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; colorClass: string; dotClass: string; step: number }
> = {
  escrow_funded: {
    label: "Paid · In Escrow",
    colorClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    dotClass: "bg-amber-400",
    step: 1,
  },
  delivered: {
    label: "Delivered · Inspect",
    colorClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    dotClass: "bg-sky-400",
    step: 2,
  },
  completed: {
    label: "Completed",
    colorClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    dotClass: "bg-emerald-400",
    step: 3,
  },
  disputed: {
    label: "Disputed · Review",
    colorClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    dotClass: "bg-rose-400",
    step: 2,
  },
  cancelled: {
    label: "Cancelled · Refunded",
    colorClass: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
    dotClass: "bg-zinc-400",
    step: 0,
  },
};

export const PLATFORM_FEE_RATE = 0.03; // 3% TradeShield protection fee (min $0.49, max $14.99)

export function calculatePlatformFee(subtotal: number): number {
  if (subtotal <= 0) return 0;
  const raw = subtotal * PLATFORM_FEE_RATE;
  const clamped = Math.min(14.99, Math.max(0.49, raw));
  return Math.round(clamped * 100) / 100;
}

export function timeAgo(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}
