import React from "react";
import {
  Coins,
  ShieldCheck,
  Zap,
  Sword,
  Trophy,
  Gift,
  Sparkles,
} from "lucide-react";

export function CategoryIcon({
  slug,
  className = "w-4 h-4",
}: {
  slug: string;
  className?: string;
}) {
  switch (slug) {
    case "currency":
      return <Coins className={className} />;
    case "accounts":
      return <ShieldCheck className={className} />;
    case "topups":
      return <Zap className={className} />;
    case "items":
      return <Sword className={className} />;
    case "boosting":
      return <Trophy className={className} />;
    case "giftcards":
      return <Gift className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}
