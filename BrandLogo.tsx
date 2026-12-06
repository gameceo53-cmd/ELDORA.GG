import React from "react";

export function BrandLogo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const iconDim = size === "sm" ? 28 : size === "lg" ? 40 : 32;
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_0_12px_rgba(255,194,10,0.35)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="eldoraGold" x1="4" y1="3" x2="36" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE169" />
            <stop offset="50%" stopColor="#FFC20A" />
            <stop offset="100%" stopColor="#D99000" />
          </linearGradient>
        </defs>
        {/* Outer Shield Crest */}
        <path
          d="M20 2.5L35 8.5V19.5C35 28.6 28.6 34.7 20 38C11.4 34.7 5 28.6 5 19.5V8.5L20 2.5Z"
          fill="url(#eldoraGold)"
        />
        {/* Inner Obsidian Cutout */}
        <path
          d="M20 6.2L31.4 10.8V19.3C31.4 26.2 26.6 31.1 20 33.8C13.4 31.1 8.6 26.2 8.6 19.3V10.8L20 6.2Z"
          fill="#0F1014"
        />
        {/* Crown / Geometric 'E' Flame Emblem */}
        <path
          d="M14 13.5H26V16.8H17.5V18.8H24.4V21.9H17.5V24H26.2V27.3H14V13.5Z"
          fill="url(#eldoraGold)"
        />
        <path d="M20 8.5L22.2 11.8H17.8L20 8.5Z" fill="#FFE169" />
      </svg>
      <span className={`font-extrabold tracking-tight text-white ${textSize} leading-none`}>
        ELDORA<span className="text-[#ffc20a]">.GG</span>
      </span>
    </span>
  );
}
