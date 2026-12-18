"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { getClientUser, signOut as authSignOut } from "@/lib/auth.client";

function RetryPaymentButton({ orderId }: { orderId: number }) {
  const [loading, setLoading] = useState(false);
  async function retry() {
    setLoading(true);
    try {
      const callbackUrl = window.location.origin + "/payment-callback";
      const payment = await api.post<{ redirectUrl: string }>(
        `/api/payment/order/${orderId}/initiate?returnUrl=${encodeURIComponent(callbackUrl)}`
      );
      window.location.href = payment.redirectUrl;
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Could not initiate payment.");
      setLoading(false);
    }
  }
  return (
    <button onClick={retry} disabled={loading}
      className="text-xs bg-brand text-white px-4 py-2 font-display font-normal uppercase tracking-widest hover:opacity-90 disabled:opacity-50 transition">
      {loading ? "Redirecting…" : "Complete Payment"}
    </button>
  );
}

type Tab = "bookings" | "orders" | "gift-cards";

interface Booking {
  id: number; workshopTitle: string; workshopSessionId: number; workshopId: number;
  sessionStartTime: string; status: string; participantCount: number; totalAmount: number;
  hasBeenRescheduled: boolean;
}

interface Session {
  id: number; workshopId: number; workshopTitle: string;
  startTime: string; availableSpots: number;
}

interface Order {
  id: number; status: string; totalAmount: number; createdAt: string;
  items: { productName: string; quantity: number; unitPrice: number }[];
}

interface MyGiftCard {
  id: number; code: string; initialBalance: number; currentBalance: number;
  expiresAt?: string; isActive: boolean; purchasedViaOrderId?: number; createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  Confirmed:  "text-brand bg-brand/10",
  Pending:    "text-warning bg-warning/10",
  Cancelled:  "text-danger bg-danger/10",
  NoShow:     "text-gray-400 bg-gray-100",
  Completed:  "text-brand bg-brand/10",
  Paid:       "text-brand bg-brand/10",
  Processing: "text-warning bg-warning/10",
  Shipped:    "text-info bg-info/10",
  Delivered:  "text-brand bg-brand/10",
};

export default function AccountPage() {
  const router = useRouter();
  const [user] = useState(() => getClientUser());
  const [tab, setTab] = useState<Tab>("bookings");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rescheduleBooking, setRescheduleBooking] = useState<Booking | null>(null);
  const [rescheduleSessions, setRescheduleSessions] = useState<Session[]>([]);
  const [rescheduleNewId, setRescheduleNewId] = useState("");
  const [rescheduleSaving, setRescheduleSaving] = useState(false);
  const [rescheduleError, setRescheduleError] = useState("");

  const [giftCode, setGiftCode] = useState("");
  const [giftResult, setGiftResult] = useState<{ code: string; balance: number; expiresAt?: string } | null>(null);
  const [giftError, setGiftError] = useState("");
  const [giftChecking, setGiftChecking] = useState(false);
  const [myGiftCards, setMyGiftCards] = useState<MyGiftCard[]>([]);
  const [myGiftCardsLoading, setMyGiftCardsLoading] = useState(false);

  useEffect(() => {
    if (!user) { router.push("/account/login"); }
  }, [user, router]);

  useEffect(() => {
    if (!user) return;
    if (tab === "gift-cards") {
      setMyGiftCardsLoading(true);
      api.get<MyGiftCard[]>("/api/gift-cards/my")
        .then(setMyGiftCards)
        .catch(() => {})
        .finally(() => setMyGiftCardsLoading(false));
      return;
    }
    setLoading(true);
    setError("");
    if (tab === "bookings") {
      api.get<Booking[]>("/api/bookings/my")
        .then(setBookings)
        .catch(() => setError("Could not load bookings."))
        .finally(() => setLoading(false));
    } else {
      api.get<Order[]>("/api/orders/my")
        .then(setOrders)
        .catch(() => setError("Could not load orders."))
        .finally(() => setLoading(false));
    }
  }, [tab, user]);

  async function checkGiftCard(e: React.FormEvent) {
    e.preventDefault();
    setGiftError(""); setGiftResult(null); setGiftChecking(true);
    try {
      const data = await api.get<{ code: string; balance: number; expiresAt?: string }>(`/api/gift-cards/check/${giftCode.trim().toUpperCase()}`);
      setGiftResult(data);
    } catch (err: unknown) {
      setGiftError(err instanceof Error ? err.message : "Card not found.");
    } finally {
      setGiftChecking(false);
    }
  }

  async function openReschedule(b: Booking) {
    setRescheduleBooking(b);
    setRescheduleNewId("");
    setRescheduleError("");
    if (!b.workshopId) return;
    const sessions = await api.get<Session[]>(`/api/sessions/workshop/${b.workshopId}`);
    setRescheduleSessions(sessions.filter(s => s.id !== b.workshopSessionId));
  }

  async function submitReschedule() {
    if (!rescheduleBooking || !rescheduleNewId) return;
    setRescheduleSaving(true); setRescheduleError("");
    try {
      await api.patch(`/api/bookings/${rescheduleBooking.id}/reschedule`, { newSessionId: Number(rescheduleNewId) });
      setRescheduleBooking(null);
      const updated = await api.get<Booking[]>("/api/bookings/my");
      setBookings(updated);
    } catch (err: unknown) {
      setRescheduleError(err instanceof Error ? err.message : "Could not reschedule.");
    } finally { setRescheduleSaving(false); }
  }

  async function downloadInvoice(orderId: number) {
    try {
      const blob = await api.getBlob(`/api/orders/${orderId}/invoice`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${String(orderId).padStart(6, "0")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Could not download invoice.");
    }
  }

  async function handleSignOut() {
    await authSignOut();
    window.dispatchEvent(new Event("cs_user_update"));
    router.push("/");
  }

  if (!user) return null;

  const TAB_LABELS: Record<Tab, string> = {
    bookings: "Bookings",
    orders: "Orders",
    "gift-cards": "Gift Cards",
  };

  return (
    <div className="bg-page min-h-screen">

      {/* ── Hero header ─────────────────────────────────────────── */}
      <div className="border-b border-black/[0.07] py-14 px-6">
        <div className="max-w-4xl mx-auto flex items-end justify-between gap-4">
          <div>
            <p className="font-ui text-xs font-normal tracking-[0.18em] uppercase text-brand mb-2">
              My Account
            </p>
            <h1
              className="font-display font-normal uppercase text-ink leading-none"
              style={{ fontSize: "clamp(2.4rem, 6vw, 4.5rem)" }}
            >
              {user.firstName} {user.lastName}
            </h1>
            <p className="font-ui text-sm text-gray-400 mt-2">{user.email}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="font-display font-normal uppercase text-xs tracking-widest text-gray-400 hover:text-danger transition shrink-0 pb-1"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* ── Tab bar ─────────────────────────────────────────────── */}
      <div className="border-b border-black/[0.07] px-6">
        <div className="max-w-4xl mx-auto flex gap-0">
          {(["bookings", "orders", "gift-cards"] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`font-display font-normal uppercase text-xs tracking-widest px-6 py-4 border-b-2 transition ${
                tab === t
                  ? "border-brand text-brand"
                  : "border-transparent text-gray-400 hover:text-gray-700"
              }`}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ─────────────────────────────────────────────── */}
      <div className="max-w-4xl mx-auto px-6 py-10">

        {error ? (
          <p className="text-center text-sm text-gray-400 py-16">{error}</p>
        ) : loading && tab !== "gift-cards" ? (
          <div className="flex justify-center py-20">
            <div className="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : tab === "bookings" ? (

          bookings.length === 0 ? (
            <div className="text-center py-20">
              <p className="font-display font-normal uppercase text-gray-200 mb-3" style={{ fontSize: "clamp(1.5rem, 3vw, 2.5rem)" }}>
                No Bookings Yet
              </p>
              <p className="font-ui text-sm text-gray-400 mb-7">Book a workshop or walk-in and it will appear here.</p>
              <Link
                href="/workshops"
                className="inline-flex font-display font-normal uppercase text-xs tracking-widest bg-brand text-white px-7 py-3.5 hover:opacity-90 transition"
              >
                Browse Workshops
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map(b => (
                <div key={b.id} className="border border-black/[0.07] p-5 hover:border-black/[0.15] transition">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-normal uppercase text-ink leading-tight mb-1.5" style={{ fontSize: "clamp(1rem, 1.5vw, 1.15rem)" }}>
                        {b.workshopTitle}
                      </p>
                      <p className="font-ui text-sm text-gray-500">
                        {new Date(b.sessionStartTime).toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                        {" · "}
                        {new Date(b.sessionStartTime).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      <p className="font-ui text-xs text-gray-400 mt-1">
                        {b.participantCount} participant{b.participantCount > 1 ? "s" : ""}
                        {" · "}
                        {b.totalAmount.toFixed(3)} KWD
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className={`font-ui text-xs px-3 py-1 font-normal ${STATUS_COLORS[b.status] ?? "text-gray-500 bg-gray-100"}`}>
                        {b.status}
                      </span>
                      {!b.hasBeenRescheduled && (b.status === "Confirmed" || b.status === "Pending") && (
                        <button
                          onClick={() => openReschedule(b)}
                          className="font-ui text-xs text-brand hover:underline"
                        >
                          Reschedule
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )

        ) : tab === "orders" ? (

          orders.length === 0 ? (
            <div className="text-center py-20">
              <p className="font-display font-normal uppercase text-gray-200 mb-3" style={{ fontSize: "clamp(1.5rem, 3vw, 2.5rem)" }}>
                No Orders Yet
              </p>
              <p className="font-ui text-sm text-gray-400 mb-7">Your shop purchases will appear here.</p>
              <Link
                href="/shop"
                className="inline-flex font-display font-normal uppercase text-xs tracking-widest bg-brand text-white px-7 py-3.5 hover:opacity-90 transition"
              >
                Visit the Shop
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map(o => {
                const isPending = o.status === "Pending";
                return (
                  <div key={o.id} className={`border p-5 ${isPending ? "border-warning/20 bg-warning/5" : "border-black/[0.07] hover:border-black/[0.15]"} transition`}>
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div>
                        <p className="font-display font-normal uppercase text-ink" style={{ fontSize: "clamp(0.9rem, 1.4vw, 1.05rem)" }}>
                          Order #{String(o.id).padStart(5, "0")}
                        </p>
                        <p className="font-ui text-xs text-gray-400 mt-0.5">
                          {new Date(o.createdAt).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className={`font-ui text-xs px-3 py-1 font-normal ${isPending ? "text-warning bg-warning/10" : (STATUS_COLORS[o.status] ?? "text-gray-500 bg-gray-100")}`}>
                          {isPending ? "Awaiting Payment" : o.status}
                        </span>
                        <p className="font-display font-normal text-ink" style={{ fontSize: "clamp(1rem, 1.5vw, 1.1rem)" }}>
                          {o.totalAmount.toFixed(3)} KWD
                        </p>
                      </div>
                    </div>
                    <div className="border-t border-black/[0.06] pt-3 space-y-1.5">
                      {o.items.map((item, i) => (
                        <div key={i} className="flex items-center justify-between gap-2">
                          <p className="font-ui text-sm text-gray-600">{item.productName}</p>
                          <p className="font-ui text-xs text-gray-400 shrink-0">
                            {"×"}{item.quantity} {"—"} {(item.unitPrice * item.quantity).toFixed(3)} KWD
                          </p>
                        </div>
                      ))}
                    </div>
                    {isPending ? (
                      <div className="mt-4 pt-3 border-t border-warning/20 flex items-center justify-between">
                        <p className="font-ui text-xs text-warning">Payment not completed.</p>
                        <RetryPaymentButton orderId={o.id} />
                      </div>
                    ) : (
                      <div className="mt-3 pt-3 border-t border-black/[0.06] flex justify-end">
                        <button
                          onClick={() => downloadInvoice(o.id)}
                          className="font-ui text-xs text-brand hover:underline"
                        >
                          Download Invoice
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )

        ) : (

          /* Gift cards */
          <div className="max-w-md space-y-6">
            {myGiftCardsLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-5 h-5 border-2 border-brand border-t-transparent rounded-full animate-spin" />
              </div>
            ) : myGiftCards.length > 0 && (
              <div>
                <p className="font-ui text-xs uppercase tracking-widest text-gray-400 mb-3">Your Gift Cards</p>
                <div className="space-y-3 mb-2">
                  {myGiftCards.map(gc => (
                    <div key={gc.id} className="border border-black/[0.07] p-5">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-mono text-sm text-gray-800 tracking-widest">{gc.code}</p>
                          {gc.expiresAt && (
                            <p className="font-ui text-xs text-gray-400 mt-1">
                              Expires {new Date(gc.expiresAt).toLocaleDateString("en-GB", { month: "long", day: "numeric", year: "numeric" })}
                            </p>
                          )}
                          {!gc.isActive && (
                            <p className="font-ui text-xs text-gray-300 mt-1">Fully used</p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <p className={`font-display font-normal text-xl ${gc.isActive ? "text-brand" : "text-gray-300"}`}>
                            {gc.currentBalance.toFixed(3)}
                          </p>
                          <p className="font-ui text-xs text-gray-400">KWD remaining</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div>
              <h2 className="font-display font-normal uppercase text-ink mb-1" style={{ fontSize: "clamp(1.3rem, 2.5vw, 2rem)" }}>
                Check Gift Card
              </h2>
              <p className="font-ui text-sm text-gray-400">Enter your gift card code to see the remaining balance.</p>
            </div>
            <form onSubmit={checkGiftCard} className="flex gap-2">
              <input
                required
                value={giftCode}
                onChange={e => setGiftCode(e.target.value.toUpperCase())}
                placeholder="CS-XXXX-XXXX"
                className="flex-1 border border-black/[0.1] px-4 py-3 font-mono text-sm tracking-widest uppercase focus:outline-none focus:border-brand/60 transition"
              />
              <button
                type="submit"
                disabled={giftChecking}
                className="px-5 py-3 bg-brand text-white font-display font-normal uppercase text-xs tracking-widest hover:opacity-90 disabled:opacity-50 transition"
              >
                {giftChecking ? "…" : "Check"}
              </button>
            </form>
            {giftError && <p className="font-ui text-sm text-danger">{giftError}</p>}
            {giftResult && (
              <div className="border border-black/[0.07] p-6">
                <p className="font-ui text-xs text-gray-400 uppercase tracking-widest mb-1">Gift Card</p>
                <p className="font-mono font-normal text-gray-800 text-sm">{giftResult.code}</p>
                <p className="font-display font-normal uppercase text-ink mt-4" style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>
                  {giftResult.balance.toFixed(3)} <span className="font-ui font-normal text-base text-gray-400">KWD</span>
                </p>
                <p className="font-ui text-xs text-brand mt-1">remaining balance</p>
                {giftResult.expiresAt && (
                  <p className="font-ui text-xs text-gray-400 mt-3 pt-3 border-t border-black/[0.06]">
                    Expires {new Date(giftResult.expiresAt).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })}
                  </p>
                )}
              </div>
            )}
          </div>

        )}
      </div>

      {/* ── Reschedule modal ────────────────────────────────────── */}
      {rescheduleBooking && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-page p-7 w-full max-w-md shadow-card">
            <p className="font-ui text-xs font-normal tracking-[0.18em] uppercase text-brand mb-1">Reschedule</p>
            <h3 className="font-display font-normal uppercase text-ink leading-tight mb-5" style={{ fontSize: "clamp(1.1rem, 2vw, 1.4rem)" }}>
              {rescheduleBooking.workshopTitle}
            </h3>

            {rescheduleSessions.length === 0 ? (
              <p className="font-ui text-sm text-gray-400 mb-5">No other sessions available for this workshop.</p>
            ) : (
              <div className="space-y-2 mb-5">
                {rescheduleSessions.map(s => (
                  <label
                    key={s.id}
                    className={`flex items-center gap-3 p-3.5 border cursor-pointer transition ${
                      rescheduleNewId === String(s.id)
                        ? "border-brand bg-brand/5"
                        : "border-black/[0.07] hover:border-brand/30"
                    }`}
                  >
                    <input
                      type="radio" name="newSession" value={s.id}
                      checked={rescheduleNewId === String(s.id)}
                      onChange={e => setRescheduleNewId(e.target.value)}
                      className="accent-[var(--color-brand)]"
                    />
                    <div>
                      <p className="font-ui text-sm font-normal text-gray-800">
                        {new Date(s.startTime).toLocaleDateString("en-GB", { weekday: "long", month: "long", day: "numeric" })}
                        {" at "}
                        {new Date(s.startTime).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      <p className="font-ui text-xs text-gray-400">{s.availableSpots} spots available</p>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {rescheduleError && <p className="font-ui text-sm text-danger mb-3">{rescheduleError}</p>}

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setRescheduleBooking(null)}
                className="font-display font-normal uppercase text-xs tracking-widest px-5 py-2.5 text-gray-400 hover:text-gray-700 transition"
              >
                Cancel
              </button>
              <button
                disabled={!rescheduleNewId || rescheduleSaving}
                onClick={submitReschedule}
                className="font-display font-normal uppercase text-xs tracking-widest px-6 py-2.5 bg-brand text-white hover:opacity-90 disabled:opacity-50 transition"
              >
                {rescheduleSaving ? "Saving…" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
