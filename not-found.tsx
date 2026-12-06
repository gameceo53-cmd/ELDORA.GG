import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4 py-20">
      <div className="max-w-md w-full text-center space-y-5">
        <span className="w-16 h-16 mx-auto rounded-2xl bg-[#ffc20a]/12 border border-[#ffc20a]/30 text-[#ffc20a] flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" />
        </span>
        <div className="space-y-2">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#ffc20a]">
            404 · Offer or Page Not Found
          </p>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            This loot vault is empty.
          </h1>
          <p className="text-sm text-zinc-400">
            The listing or page you&apos;re looking for may have sold out or moved.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-xs font-extrabold transition"
          >
            Back Home
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/browse"
            className="px-5 py-2.5 rounded-xl bg-[#191b23] border border-[#2a2e3d] hover:border-zinc-500 text-white text-xs font-bold transition"
          >
            Browse All Offers
          </Link>
        </div>
      </div>
    </div>
  );
}
