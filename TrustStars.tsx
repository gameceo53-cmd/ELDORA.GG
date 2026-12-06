import React from "react";
import { Star, BadgeCheck } from "lucide-react";

export function TrustStars({
  rating = 5,
  size = "sm",
}: {
  rating?: number;
  size?: "xs" | "sm" | "md";
}) {
  const boxClass =
    size === "xs"
      ? "w-4 h-4 rounded-[3px]"
      : size === "md"
        ? "w-6 h-6 rounded"
        : "w-[18px] h-[18px] rounded-[3px]";
  const iconClass =
    size === "xs" ? "w-2.5 h-2.5" : size === "md" ? "w-4 h-4" : "w-3 h-3";

  const filled = Math.round(rating);

  return (
    <div className="inline-flex items-center gap-[3px]" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={`${boxClass} inline-flex items-center justify-center ${
            i <= filled ? "bg-[#00b67a] text-white" : "bg-[#2a2e3d] text-zinc-500"
          }`}
        >
          <Star className={`${iconClass} fill-current`} />
        </span>
      ))}
    </div>
  );
}

export function SellerAvatar({
  username,
  color = "#ffc20a",
  isOnline = false,
  size = "sm",
}: {
  username: string;
  color?: string;
  isOnline?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const dim =
    size === "xs"
      ? "w-6 h-6 text-[10px]"
      : size === "sm"
        ? "w-8 h-8 text-xs"
        : size === "lg"
          ? "w-14 h-14 text-xl"
          : "w-10 h-10 text-sm";

  const dot =
    size === "lg"
      ? "w-3.5 h-3.5 border-2"
      : size === "md"
        ? "w-3 h-3 border-2"
        : "w-2.5 h-2.5 border-[1.5px]";

  const initial = (username || "E").slice(0, 2).toUpperCase();

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${dim} rounded-full flex items-center justify-center font-extrabold text-[#0f1014] shadow-inner`}
        style={{ backgroundColor: color }}
      >
        {initial}
      </div>
      <span
        className={`absolute -bottom-0.5 -right-0.5 ${dot} rounded-full border-[#191b23] ${
          isOnline ? "bg-[#00c853]" : "bg-zinc-500"
        }`}
        title={isOnline ? "Online now" : "Offline"}
      />
    </div>
  );
}

export function VerifiedBadge({ label }: { label?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 text-[#00c853]"
      title="ID-Verified Eldora Seller"
    >
      <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
      {label && <span className="text-[11px] font-semibold">{label}</span>}
    </span>
  );
}
