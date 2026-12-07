"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import {
  SellerAvatar,
  TrustStars,
  VerifiedBadge,
} from "@/components/TrustStars";
import {
  formatMoney,
  ORDER_STATUS_META,
  timeAgo,
} from "@/lib/constants";
import {
  ShieldCheck,
  ChevronLeft,
  Send,
  CheckCircle2,
  PackageCheck,
  AlertTriangle,
  Copy,
  Check,
  Lock,
  Loader2,
  Star,
  XCircle,
  Clock,
  KeyRound,
} from "lucide-react";

type OrderDetailPayload = {
  order: {
    id: string;
    orderNumber: string;
    listingId: string;
    listingTitleSnapshot: string;
    gameNameSnapshot: string;
    gameSlugSnapshot: string;
    categorySnapshot: string;
    unitLabelSnapshot: string;
    quantity: number;
    unitPrice: string;
    platformFee: string;
    totalPrice: string;
    paymentMethod: string;
    deliveryTarget: string;
    deliveryProof: string | null;
    status: string;
    disputeReason: string | null;
    hasReview: boolean;
    createdAt: string;
    deliveredAt: string | null;
    completedAt: string | null;
  };
  myRole: "buyer" | "seller";
  buyer: {
    id: string;
    username: string;
    avatarColor: string;
    isOnline: boolean;
    completedOrders: number;
  } | null;
  seller: {
    id: string;
    username: string;
    avatarColor: string;
    isOnline: boolean;
    isVerifiedSeller: boolean;
    sellerLevel: number;
    sellerRating: number;
    completedOrders: number;
    avgDeliveryMinutes: number;
  } | null;
  gameCoverImage: string;
  listing: {
    id: string;
    warrantyDays: number;
    deliveryType: string;
    deliveryTimeMinutes: number;
    serverRegion: string;
    platform: string;
  } | null;
  review: {
    id: string;
    rating: number;
    comment: string;
    createdAt: string;
  } | null;
};

type ChatMessage = {
  id: string;
  senderId: string;
  senderUsername: string;
  senderAvatarColor: string;
  content: string;
  isSystem: boolean;
  createdAt: string;
};

const STEPS = [
  { key: 1, label: "Paid in Escrow", desc: "Funds locked in vault" },
  { key: 2, label: "Delivered", desc: "Inspect item or login" },
  { key: 3, label: "Completed", desc: "Funds released safely" },
];

export default function OrderRoomPage() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id;
  const { user, currency, refreshUser, showToast } = useApp();

  const [data, setData] = useState<OrderDetailPayload | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const prevMsgCount = useRef(0);

  // Action states
  const [deliveryProof, setDeliveryProof] = useState("");
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedProof, setCopiedProof] = useState(false);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
      if (res.status === 401) {
        setError("Please sign in as the buyer or seller to access this Order Room.");
        return;
      }
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error ?? "Unable to load order.");
        return;
      }
      const json: OrderDetailPayload = await res.json();
      setData(json);
      setError(null);
    } catch {
      setError("Network error loading order.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  const loadMessages = useCallback(async () => {
    if (!orderId || !user) return;
    try {
      const res = await fetch(`/api/orders/${orderId}/messages`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setMessages(json.messages ?? []);
      }
    } catch {
      // ignore transient poll failures
    }
  }, [orderId, user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOrder();
      void loadMessages();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadOrder, loadMessages]);

  // Live polling every 3 seconds
  useEffect(() => {
    if (!user || !orderId || error) return;
    const interval = setInterval(() => {
      loadMessages();
      loadOrder();
    }, 3500);
    return () => clearInterval(interval);
  }, [user, orderId, error, loadMessages, loadOrder]);

  // Scroll chat to bottom only when message count grows
  useEffect(() => {
    if (messages.length > prevMsgCount.current) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      prevMsgCount.current = messages.length;
    }
  }, [messages.length]);

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || !orderId) return;
    setSendingMsg(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      if (res.ok) {
        const json = await res.json();
        setMessages((prev) => [...prev, json.message]);
        setChatInput("");
      } else {
        const j = await res.json().catch(() => ({}));
        showToast(j.error ?? "Failed to send message", "error");
      }
    } finally {
      setSendingMsg(false);
    }
  }

  async function runOrderAction(
    action: "deliver" | "complete" | "dispute" | "cancel",
    extra?: { deliveryProof?: string; disputeReason?: string }
  ) {
    if (!orderId) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error ?? "Action failed", "error");
        return;
      }

      if (action === "deliver") {
        showToast("Order marked as delivered! Buyer notified to inspect.", "success");
        setDeliveryProof("");
      } else if (action === "complete") {
        showToast("Delivery confirmed! Escrow funds released to seller.", "success");
      } else if (action === "dispute") {
        showToast("Dispute opened. Escrow funds are safely frozen.", "info");
        setDisputeOpen(false);
      } else if (action === "cancel") {
        showToast("Order cancelled and refunded to buyer wallet.", "info");
      }

      await Promise.all([loadOrder(), loadMessages(), refreshUser()]);
    } catch {
      showToast("Network error performing action", "error");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!orderId) return;
    if (reviewComment.trim().length < 5) {
      showToast("Please write a short review (at least 5 characters).", "error");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error ?? "Could not submit review", "error");
        return;
      }
      showToast("Verified review published! Seller rating updated.", "success");
      await loadOrder();
    } finally {
      setSubmittingReview(false);
    }
  }

  function copyVaultText(text: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedProof(true);
      showToast("Delivery details copied to clipboard!", "info");
      setTimeout(() => setCopiedProof(false), 2000);
    });
  }

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center gap-3 text-zinc-400 text-sm">
        <Loader2 className="w-6 h-6 animate-spin text-[#ffc20a]" />
        Entering encrypted TradeShield™ Order Room...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
        <span className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/15 text-rose-400 flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </span>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-white">Order Room Restricted</h1>
          <p className="text-sm text-zinc-400">{error ?? "Order not found."}</p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <Link
            href={`/login?next=${encodeURIComponent(`/orders/${orderId ?? ""}`)}`}
            className="px-5 py-2.5 rounded-xl bg-[#ffc20a] text-[#0f1014] text-xs font-extrabold"
          >
            Switch Account / Log In
          </Link>
          <Link
            href="/orders"
            className="px-5 py-2.5 rounded-xl bg-[#191b23] border border-[#2a2e3d] text-white text-xs font-bold"
          >
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  const { order, myRole, buyer, seller, gameCoverImage, listing, review } = data;
  const statusMeta =
    ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.escrow_funded;
  const counterpart = myRole === "buyer" ? seller : buyer;
  const subtotal = parseFloat(order.unitPrice) * order.quantity;

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#161821] border border-[#262a37] text-xs font-bold text-zinc-300 hover:text-white hover:border-zinc-500 transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Orders
          </Link>
          <span className="font-mono text-sm font-extrabold text-[#ffc20a]">
            #{order.orderNumber}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${statusMeta.colorClass}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
            {statusMeta.label}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
          <ShieldCheck className="w-4 h-4 text-[#00c853]" />
          You are viewing as{" "}
          <strong className="text-white uppercase">{myRole}</strong> ·{" "}
          {listing?.warrantyDays ?? 14}-day warranty
        </span>
      </div>

      {/* 3-Step Visual Escrow Progress Bar */}
      <div className="rounded-2xl bg-[#161821] border border-[#262a37] p-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {STEPS.map((step) => {
            const isCancelled = order.status === "cancelled";
            const isDisputed = order.status === "disputed" && step.key === 2;
            const active = !isCancelled && statusMeta.step >= step.key;
            const current = !isCancelled && statusMeta.step === step.key;
            return (
              <div
                key={step.key}
                className={`flex items-center gap-3.5 p-3 rounded-xl border transition ${
                  isDisputed
                    ? "bg-rose-500/10 border-rose-500/40"
                    : current
                      ? "bg-[#ffc20a]/10 border-[#ffc20a]/50"
                      : active
                        ? "bg-emerald-500/8 border-emerald-500/30"
                        : "bg-[#101218] border-[#222634] opacity-60"
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                    isDisputed
                      ? "bg-rose-500 text-white"
                      : active
                        ? order.status === "completed" || statusMeta.step > step.key
                          ? "bg-[#00c853] text-[#05180c]"
                          : "bg-[#ffc20a] text-[#0f1014]"
                        : "bg-[#222634] text-zinc-400"
                  }`}
                >
                  {isDisputed ? (
                    "!"
                  ) : order.status === "completed" || statusMeta.step > step.key ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    step.key
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white">
                    {isDisputed ? "Disputed · Under Review" : step.label}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {isDisputed ? "Escrow funds frozen" : step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Room: Left Actions & Summary | Right Live Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT 5 COLS: Action Console + Delivery Vault + Order Summary */}
        <div className="lg:col-span-5 space-y-5">
          {/* Secure Delivery Vault (visible once delivered or completed) */}
          {order.deliveryProof && (
            <div className="rounded-2xl bg-gradient-to-br from-[#122019] to-[#151822] border border-[#00c853]/45 p-5 space-y-3 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#00c853]">
                  <KeyRound className="w-4 h-4" />
                  Secure Delivery Vault
                </span>
                <button
                  type="button"
                  onClick={() => copyVaultText(order.deliveryProof!)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0f1014]/80 border border-[#00c853]/30 text-[11px] font-bold text-emerald-200 hover:bg-[#00c853]/20 transition cursor-pointer"
                >
                  {copiedProof ? (
                    <>
                      <Check className="w-3 h-3" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> Copy
                    </>
                  )}
                </button>
              </div>
              <div className="rounded-xl bg-[#0b0d12] border border-[#26352e] p-3.5 font-mono text-xs text-emerald-100 whitespace-pre-wrap break-words leading-relaxed">
                {order.deliveryProof}
              </div>
              {order.deliveredAt && (
                <p className="text-[11px] text-zinc-400">
                  Delivered {timeAgo(order.deliveredAt)} · Verify everything before releasing escrow.
                </p>
              )}
            </div>
          )}

          {/* Dispute Banner */}
          {order.status === "disputed" && (
            <div className="rounded-2xl bg-rose-500/10 border border-rose-500/40 p-5 space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                TradeShield™ Dispute Active
              </p>
              <p className="text-xs text-rose-100 leading-relaxed">
                Funds ({formatMoney(order.totalPrice, currency)}) are safely frozen. A senior
                dispute specialist reviews chat logs and proof within 15 minutes.
              </p>
              {order.disputeReason && (
                <p className="text-xs font-medium text-white bg-black/30 rounded-xl p-3 border border-rose-500/20">
                  Reason: &ldquo;{order.disputeReason}&rdquo;
                </p>
              )}
            </div>
          )}

          {/* SELLER ACTION CONSOLE (When escrow_funded) */}
          {myRole === "seller" && order.status === "escrow_funded" && (
            <div className="rounded-2xl bg-[#161821] border border-[#ffc20a]/45 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#ffc20a]/15 text-[#ffc20a] flex items-center justify-center shrink-0">
                  <PackageCheck className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    Fulfill & Deliver Order
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Target: <strong className="text-white">{order.deliveryTarget}</strong>
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-zinc-300">
                  Credentials, Redemption Code, or In-Game Trade Proof
                </label>
                <textarea
                  rows={3}
                  value={deliveryProof}
                  onChange={(e) => setDeliveryProof(e.target.value)}
                  placeholder="e.g. Traded 340M GP face-to-face at W302 Grand Exchange to NovaKnight99 — or enter account login & recovery webmail..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() =>
                    runOrderAction("deliver", { deliveryProof })
                  }
                  className="w-full py-3 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {actionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <PackageCheck className="w-4 h-4" />
                  )}
                  Mark Order as Delivered
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => runOrderAction("cancel")}
                  className="w-full py-2 rounded-xl bg-[#101218] hover:bg-rose-500/10 border border-[#2a2e3d] hover:border-rose-500/40 text-zinc-400 hover:text-rose-300 text-xs font-bold transition cursor-pointer"
                >
                  Cancel & Refund Buyer
                </button>
              </div>
            </div>
          )}

          {/* BUYER ACTION CONSOLE */}
          {myRole === "buyer" &&
            (order.status === "delivered" || order.status === "escrow_funded") && (
              <div className="rounded-2xl bg-[#161821] border border-[#2b3042] p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    {order.status === "delivered"
                      ? "Inspect & Confirm Delivery"
                      : "Waiting for Seller Delivery"}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    {order.status === "delivered"
                      ? `Verify your ${order.gameNameSnapshot} item or account login above. Once confirmed, ${formatMoney(subtotal, currency)} is released to ${seller?.username}.`
                      : `Your ${formatMoney(order.totalPrice, currency)} payment is locked in TradeShield™ Escrow. Coordinate with ${seller?.username} in chat on the right.`}
                  </p>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => runOrderAction("complete")}
                    className={`w-full py-3 rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer ${
                      order.status === "delivered"
                        ? "bg-[#00c853] hover:bg-[#00db5b] text-[#051a0d] emerald-glow"
                        : "bg-[#232735] hover:bg-[#00c853] text-white hover:text-[#051a0d]"
                    }`}
                  >
                    {actionLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    Confirm Delivery & Release Funds
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => setDisputeOpen((v) => !v)}
                      className="py-2.5 rounded-xl bg-[#101218] hover:bg-rose-500/10 border border-[#2a2e3d] hover:border-rose-500/40 text-xs font-bold text-rose-300 flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Open Dispute
                    </button>
                    {order.status === "escrow_funded" ? (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => runOrderAction("cancel")}
                        className="py-2.5 rounded-xl bg-[#101218] hover:bg-[#222634] border border-[#2a2e3d] text-xs font-bold text-zinc-300 flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel Order
                      </button>
                    ) : (
                      <Link
                        href="/tradeshield"
                        className="py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] text-xs font-bold text-zinc-300 flex items-center justify-center gap-1.5 hover:text-white transition"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#00c853]" />
                        Protection FAQ
                      </Link>
                    )}
                  </div>
                </div>

                {disputeOpen && (
                  <div className="pt-3 border-t border-[#232735] space-y-2.5">
                    <label className="block text-xs font-bold text-rose-300">
                      Describe the issue for TradeShield™ Support
                    </label>
                    <textarea
                      rows={3}
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      placeholder="e.g. Incorrect login credentials / item quantity mismatch / seller unresponsive..."
                      className="w-full px-3 py-2 rounded-xl bg-[#101218] border border-rose-500/40 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() =>
                        runOrderAction("dispute", { disputeReason })
                      }
                      className="w-full py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold transition cursor-pointer"
                    >
                      Freeze Escrow & Submit Dispute
                    </button>
                  </div>
                )}
              </div>
            )}

          {/* BUYER REVIEW FORM (Once completed) */}
          {myRole === "buyer" && order.status === "completed" && !order.hasReview && (
            <form
              onSubmit={handleSubmitReview}
              className="rounded-2xl bg-gradient-to-br from-[#1d1a10] to-[#161821] border border-[#ffc20a]/45 p-5 space-y-4"
            >
              <div>
                <h2 className="text-sm font-extrabold text-white">
                  Rate your experience with {seller?.username}
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Verified reviews update the seller&apos;s live marketplace rating.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition cursor-pointer ${
                      star <= reviewRating
                        ? "bg-[#00b67a] text-white"
                        : "bg-[#101218] border border-[#2a2e3d] text-zinc-500"
                    }`}
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                ))}
                <span className="text-xs font-bold text-[#00b67a] ml-1">
                  {reviewRating} / 5
                </span>
              </div>

              <textarea
                rows={3}
                required
                minLength={5}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Fast delivery, super friendly seller, item matched description 100%!"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#101218] border border-[#2a2e3d] focus:border-[#ffc20a] text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-xs font-extrabold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {submittingReview && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Publish Verified Review
              </button>
            </form>
          )}

          {/* Submitted Review Display */}
          {review && (
            <div className="rounded-2xl bg-[#161821] border border-[#00b67a]/35 p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#00b67a]">
                  Verified Review Posted
                </span>
                <TrustStars rating={review.rating} size="xs" />
              </div>
              <p className="text-xs text-zinc-200 leading-relaxed">
                &ldquo;{review.comment}&rdquo;
              </p>
            </div>
          )}

          {/* Order Receipt Card */}
          <div className="rounded-2xl bg-[#161821] border border-[#262a37] p-5 space-y-4">
            <div className="flex items-start gap-3">
              <img
                src={gameCoverImage}
                alt={order.gameNameSnapshot}
                className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/10"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#ffc20a] uppercase">
                  {order.gameNameSnapshot} · {order.categorySnapshot}
                </p>
                <Link
                  href={`/offers/${order.listingId}`}
                  className="text-sm font-bold text-white hover:text-[#ffc20a] transition line-clamp-2"
                >
                  {order.listingTitleSnapshot}
                </Link>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#232735] text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-zinc-400">Quantity</span>
                <span className="text-white font-semibold">
                  {order.quantity.toLocaleString()} × {order.unitLabelSnapshot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Delivery Target</span>
                <span className="text-white font-semibold truncate max-w-[200px]">
                  {order.deliveryTarget}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Payment Method</span>
                <span className="text-zinc-200 uppercase font-semibold">
                  {order.paymentMethod.replace("_", " ")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Subtotal</span>
                <span className="text-zinc-200">
                  {formatMoney(subtotal, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">TradeShield™ Fee</span>
                <span className="text-zinc-200">
                  {formatMoney(order.platformFee, currency)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#232735] flex justify-between items-baseline">
                <span className="font-extrabold text-white">Total Escrow</span>
                <span className="text-base font-extrabold text-[#ffc20a]">
                  {formatMoney(order.totalPrice, currency)}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-zinc-500 flex items-center gap-1.5">
              <Clock className="w-3 h-3" />
              Created {timeAgo(order.createdAt)}
            </p>
          </div>
        </div>

        {/* RIGHT 7 COLS: LIVE ORDER CHAT */}
        <div className="lg:col-span-7 rounded-3xl bg-[#161821] border border-[#262a37] flex flex-col h-[600px] lg:h-[680px] overflow-hidden shadow-2xl">
          {/* Chat Header */}
          <div className="px-5 py-4 bg-[#12141b] border-b border-[#232735] flex items-center justify-between gap-3 shrink-0">
            {counterpart ? (
              <Link
                href={
                  myRole === "buyer"
                    ? `/sellers/${encodeURIComponent(counterpart.username)}`
                    : "#"
                }
                className="flex items-center gap-3 min-w-0"
              >
                <SellerAvatar
                  username={counterpart.username}
                  color={counterpart.avatarColor}
                  isOnline={counterpart.isOnline}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-extrabold text-white truncate">
                      {counterpart.username}
                    </span>
                    {myRole === "buyer" && seller?.isVerifiedSeller && (
                      <VerifiedBadge />
                    )}
                    <span className="px-2 py-0.5 rounded bg-[#1d202b] text-[10px] font-bold text-zinc-400 uppercase">
                      {myRole === "buyer" ? "Seller" : "Buyer"}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    {counterpart.isOnline ? (
                      <span className="text-[#00c853] font-semibold">
                        ● Online now
                      </span>
                    ) : (
                      "Offline · Email alerts active"
                    )}
                    {myRole === "buyer" && seller && (
                      <span>
                        {" "}
                        · {seller.sellerRating.toFixed(1)}% ({seller.completedOrders.toLocaleString()} orders)
                      </span>
                    )}
                  </p>
                </div>
              </Link>
            ) : (
              <span className="text-sm font-bold text-white">Order Chat</span>
            )}

            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
              <Lock className="w-3 h-3" />
              Live · Logged by TradeShield™
            </span>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-[#0f1117]">
            {messages.map((msg) => {
              if (msg.isSystem) {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <div className="max-w-[90%] rounded-2xl bg-[#15201a] border border-[#00c853]/30 px-4 py-2.5 text-center text-xs text-emerald-200 leading-relaxed">
                      <span className="inline-flex items-center gap-1 font-extrabold text-[#00c853] mr-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        TradeShield:
                      </span>
                      {msg.content}
                    </div>
                  </div>
                );
              }

              const isMe = msg.senderId === user?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2.5 ${
                    isMe ? "justify-end" : "justify-start"
                  }`}
                >
                  {!isMe && (
                    <SellerAvatar
                      username={msg.senderUsername}
                      color={msg.senderAvatarColor}
                      isOnline={false}
                      size="xs"
                    />
                  )}
                  <div
                    className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                      isMe
                        ? "bg-[#ffc20a] text-[#0f1014] font-medium rounded-br-sm"
                        : "bg-[#1b1f2c] text-zinc-100 border border-[#2a2f40] rounded-bl-sm"
                    }`}
                  >
                    {!isMe && (
                      <p className="text-[10px] font-extrabold text-[#ffc20a] mb-0.5">
                        {msg.senderUsername}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    <p
                      className={`text-[10px] mt-1 ${
                        isMe ? "text-[#0f1014]/65 text-right" : "text-zinc-500"
                      }`}
                    >
                      {timeAgo(msg.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Composer */}
          <form
            onSubmit={handleSendMessage}
            className="p-3.5 bg-[#12141b] border-t border-[#232735] flex items-center gap-2.5 shrink-0"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Write a message to coordinate trade delivery..."
              className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-[#0f1014] border border-[#2a2e3d] focus:border-[#ffc20a] text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sendingMsg || !chatInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl bg-[#ffc20a] hover:bg-[#ffd13b] text-[#0f1014] text-xs font-extrabold transition disabled:opacity-50 cursor-pointer shrink-0"
            >
              {sendingMsg ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
