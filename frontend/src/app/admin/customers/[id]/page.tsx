"use client";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Spinner, ErrorMsg, EmptyState, Badge } from "@/components/admin/ui";

const TOKEN = {
  accent:     "#B8721F",
  accentSoft: "#F3DFC0",
  oliveUi:    "#857D71",
  brand:      "#6B6250",
  warning:    "#C98E14",
  warningSoft:"#FDF3DC",
  info:       "#3F6764",
  danger:     "#B3261E",
  sunken:     "#EDE8E0",
  page:       "#F5F0E8",
  dark:       "#1B1915",
};

// ─── Types ────────────────────────────────────────────────────────────────────
interface Customer {
  id: number; name: string;
  email: string; phone?: string | null; role: string;
  bookingCount: number; orderCount: number;
  totalSpend?: number; giftCardBalance?: number;
  createdAt: string; lastVisit?: string;
  notes?: string | null;
  tags?: string[];
  photoConsent: boolean; emailConsent: boolean; whatsAppConsent: boolean;
  birthday?: string | null;
}

interface ArtworkItem {
  id: number; bookingId: number;
  workshopTitle: string; sessionStartTime: string;
  status: string;
}

interface BookingItem {
  id: number; workshopTitle: string; sessionStartTime: string;
  totalAmount: number; status: string; createdAt: string;
}

interface OrderItem {
  id: number; totalAmount: number; status: string; createdAt: string;
}

type Tab = "activity" | "bookings" | "orders" | "artwork" | "giftcards";

// ─── Icons ────────────────────────────────────────────────────────────────────
function IcoCalendar() {
  return <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="14" height="13" rx="1.5"/><path d="M13 2v3M7 2v3M3 8h14"/></svg>;
}
function IcoBag() {
  return <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2l-2 4v11a1 1 0 001 1h10a1 1 0 001-1V6l-2-4H6z"/><path d="M8 10a2 2 0 004 0"/></svg>;
}
function IcoEmail() {
  return <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="16" height="13" rx="1.5"/><path d="M2 7l8 5 8-5"/></svg>;
}
function IcoPhone() {
  return <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 3h3l1.5 3.5-2 1.5a10 10 0 005 5l1.5-2L17 12.5V16a1 1 0 01-1 1A14 14 0 013 4a1 1 0 011-1z"/></svg>;
}
function IcoCake() {
  return <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="9" width="16" height="9" rx="1.5"/><path d="M5 9V7a2 2 0 014 0v2M11 9V7a2 2 0 014 0v2M2 14h16"/><path d="M5 6V4M10 6V4M15 6V4"/></svg>;
}
function IcoJoined() {
  return <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="14" height="13" rx="1.5"/><path d="M13 2v3M7 2v3M3 8h14"/></svg>;
}
function IcoChevronLeft() {
  return <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M13 5l-5 5 5 5"/></svg>;
}
function IcoArtwork() {
  return <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="14" height="14" rx="2"/><circle cx="7.5" cy="7.5" r="1.5"/><path d="M18 13l-4-4L6 18"/></svg>;
}
function IcoGift() {
  return <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="8" width="16" height="11" rx="1.5"/><path d="M10 8V19M2 12h16M6 8a2 2 0 01-.27-3.98C5.5 2.5 7 2 10 2c3 0 4.5.5 4.27 2.02A2 2 0 0114 8"/></svg>;
}

// ─── Toggle ───────────────────────────────────────────────────────────────────
function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={value}
      onClick={() => onChange(!value)}
      className="relative w-10 h-6 rounded-pill transition-colors flex-shrink-0"
      style={{ backgroundColor: value ? TOKEN.brand : TOKEN.sunken }}>
      <span className="absolute top-0.5 h-5 w-5 rounded-pill bg-white shadow transition-transform"
        style={{ transform: value ? "translateX(1.25rem)" : "translateX(0.125rem)" }} />
    </button>
  );
}

// ─── Permissions panel ────────────────────────────────────────────────────────
const ALL_STAFF    = ["Admin","Owner","Employee","Manager","FrontDesk","ShopAssistant","ContentEditor"];
const SENIOR_STAFF = ["Admin","Owner","Employee","Manager"];
const SHOP_OPS     = ["Admin","Owner","Employee","Manager","ShopAssistant"];
const STUDIO_OPS   = ["Admin","Owner","Employee","Manager","FrontDesk"];
const ENGAGE_OPS   = ["Admin","Owner","Employee","Manager","ContentEditor"];
const ADMIN_OWNER  = ["Admin","Owner"];

const PERMISSIONS = [
  { label: "POS & orders",                  roles: SHOP_OPS },
  { label: "Products & inventory",          roles: SHOP_OPS },
  { label: "Discount codes & gift cards",   roles: SHOP_OPS },
  { label: "Categories & promotions",       roles: SHOP_OPS },
  { label: "Walk-in activities",            roles: SHOP_OPS },
  { label: "View all customers",            roles: ALL_STAFF },
  { label: "Activity log",                  roles: SENIOR_STAFF },
  { label: "Reports",                       roles: SENIOR_STAFF },
  { label: "Notification settings",         roles: SENIOR_STAFF },
  { label: "Bookings management",           roles: STUDIO_OPS },
  { label: "Website & newsletter",          roles: ENGAGE_OPS },
  { label: "Create / delete users",         roles: ADMIN_OWNER },
  { label: "Change user roles",             roles: ADMIN_OWNER },
  { label: "Create / edit instructors",     roles: ADMIN_OWNER },
  { label: "Edit content blocks",           roles: ADMIN_OWNER },
  { label: "Private event packages",        roles: ADMIN_OWNER },
  { label: "Create workshops & sessions",   roles: ADMIN_OWNER },
  { label: "Delete gift cards",             roles: ADMIN_OWNER },
];

function PermissionsPanel({ role }: { role: string }) {
  if (role === "Customer") return null;
  return (
    <div className="bg-white rounded-card border border-black/5 shadow-sm p-5">
      <p className="font-ui text-xs font-normal uppercase tracking-[0.1em] mb-4" style={{ color: TOKEN.oliveUi }}>
        Access & permissions
      </p>
      <div className="space-y-2">
        {PERMISSIONS.map(p => {
          const allowed = p.roles.includes(role);
          return (
            <div key={p.label} className="flex items-center justify-between gap-3">
              <span className="font-ui text-xs font-normal" style={{ color: allowed ? TOKEN.brand : TOKEN.oliveUi }}>
                {p.label}
              </span>
              {allowed ? (
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="8" fill="#E0EFEE" />
                  <path d="M4.5 8l2.5 2.5 4.5-5" stroke="#3F6764" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="8" fill="#F5E0DF" />
                  <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="#B3261E" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function initials(name: string) {
  return name.split(" ").slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("");
}
function fmt(n: number) { return `${n.toFixed(3)} KWD`; }
function dateStr(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function CustomerProfilePage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);

  const [customer, setCustomer]           = useState<Customer | null>(null);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState("");
  const [tab, setTab]                     = useState<Tab>("activity");

  // Notes
  const [notes, setNotes]                 = useState("");
  const [notesSaving, setNotesSaving]     = useState(false);

  // Consents
  const [consents, setConsents] = useState({ photoConsent: false, emailConsent: false, whatsAppConsent: false });

  // Artwork
  const [artwork, setArtwork]             = useState<ArtworkItem[] | null>(null);
  const [artworkLoading, setArtworkLoading] = useState(false);
  const [artworkError, setArtworkError]   = useState("");

  // Bookings
  const [bookings, setBookings]           = useState<BookingItem[] | null>(null);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState("");

  // Orders
  const [orders, setOrders]               = useState<OrderItem[] | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError]     = useState("");

  // Activity (combined, sorted)
  const activity = [
    ...(bookings ?? []).map(b => ({
      kind: "booking" as const,
      id: b.id, label: b.workshopTitle,
      date: b.createdAt, amount: b.totalAmount, status: b.status,
    })),
    ...(orders ?? []).map(o => ({
      kind: "order" as const,
      id: o.id, label: `Shop Order #${o.id}`,
      date: o.createdAt, amount: o.totalAmount, status: o.status,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Load customer
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api.get<Customer>(`/api/users/${id}`)
      .then(c => {
        setCustomer(c);
        setNotes(c.notes ?? "");
        setConsents({ photoConsent: c.photoConsent, emailConsent: c.emailConsent, whatsAppConsent: c.whatsAppConsent });
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  // Lazy-load artwork & bookings (needed for Activity and Artwork tabs)
  useEffect(() => {
    if (!id) return;
    if (artwork === null) {
      setArtworkLoading(true);
      api.get<ArtworkItem[]>(`/api/artwork-collection?userId=${id}`)
        .then(setArtwork).catch(e => setArtworkError(e.message)).finally(() => setArtworkLoading(false));
    }
    if (bookings === null) {
      setBookingsLoading(true);
      api.get<BookingItem[]>(`/api/bookings?userId=${id}`)
        .then(setBookings).catch(e => setBookingsError(e.message)).finally(() => setBookingsLoading(false));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Lazy-load orders when orders tab first opened
  useEffect(() => {
    if (tab === "orders" && orders === null && id) {
      setOrdersLoading(true);
      api.get<OrderItem[]>(`/api/orders?userId=${id}`)
        .then(setOrders).catch(e => setOrdersError(e.message)).finally(() => setOrdersLoading(false));
    }
  }, [tab, id, orders]);

  async function saveNotes() {
    setNotesSaving(true);
    try { await api.patch(`/api/users/${id}`, { notes }); }
    finally { setNotesSaving(false); }
  }

  async function toggleConsent(key: keyof typeof consents, value: boolean) {
    setConsents(c => ({ ...c, [key]: value }));
    await api.patch(`/api/users/${id}`, { [key]: value });
  }

  async function markCollected(artworkId: number) {
    await api.patch(`/api/artwork-collection/${artworkId}/collect`);
    setArtwork(prev => prev?.map(a => a.id === artworkId ? { ...a, status: "Collected" } : a) ?? null);
  }

  if (loading) return <Spinner />;
  if (error)   return <ErrorMsg message={error} />;
  if (!customer) return null;

  const tags = customer.tags ?? [];
  const badges = tags.filter(t => ["Member", "Repeat"].includes(t));
  const pendingArtwork = (artwork ?? []).filter(a => a.status === "Pending" || a.status === "Notified");
  const activityLoading = bookingsLoading;

  function TabBtn({ id: tabId, label, count }: { id: Tab; label: string; count?: number }) {
    const active = tab === tabId;
    return (
      <button onClick={() => setTab(tabId)}
        className="font-ui px-4 py-2.5 text-sm font-normal border-b-2 transition-colors flex items-center gap-1.5"
        style={{ borderColor: active ? TOKEN.accent : "transparent", color: active ? TOKEN.accent : TOKEN.oliveUi }}>
        {label}
        {count != null && (
          <span className="font-ui text-xs" style={{ color: active ? TOKEN.accent : TOKEN.oliveUi }}>
            {count}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="space-y-5">
      {/* Topbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/admin/customers"
            className="flex items-center gap-1 font-ui text-sm transition-colors hover:text-gray-900"
            style={{ color: TOKEN.oliveUi }}>
            <IcoChevronLeft /> Customers
          </Link>
          <span className="text-black/20">/</span>
          <span className="font-ui text-sm font-normal text-gray-900">{customer.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => router.push("/admin/workshops")}
            className="font-ui text-sm font-normal px-4 py-2 rounded-tight text-white hover:opacity-90 transition"
            style={{ backgroundColor: TOKEN.dark }}>
            New booking
          </button>
        </div>
      </div>

      {/* Profile hero card */}
      <div className="bg-white rounded-card border border-black/5 shadow-sm p-6">
        <div className="flex items-center gap-5">
          <div className="w-[72px] h-[72px] rounded-full flex items-center justify-center shrink-0 font-display font-normal text-2xl"
            style={{ backgroundColor: TOKEN.sunken, color: TOKEN.brand }}>
            {initials(customer.name)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="font-display text-2xl font-normal text-gray-900">{customer.name}</h1>
              {badges.map(b => (
                <span key={b} className="font-ui text-xs font-normal px-2.5 py-0.5 rounded-pill"
                  style={{ background: b === "Member" ? TOKEN.accentSoft : "#E8E8D4", color: b === "Member" ? TOKEN.accent : TOKEN.brand }}>
                  {b}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-2">
              {customer.phone && (
                <span className="flex items-center gap-1.5 font-ui text-sm" style={{ color: TOKEN.oliveUi }}>
                  <IcoPhone /> {customer.phone}
                </span>
              )}
              <span className="flex items-center gap-1.5 font-ui text-sm" style={{ color: TOKEN.oliveUi }}>
                <IcoEmail /> {customer.email}
              </span>
              {customer.birthday && (
                <span className="flex items-center gap-1.5 font-ui text-sm" style={{ color: TOKEN.oliveUi }}>
                  <IcoCake /> {dateStr(customer.birthday)}
                </span>
              )}
              <span className="flex items-center gap-1.5 font-ui text-sm" style={{ color: TOKEN.oliveUi }}>
                <IcoJoined /> Joined {dateStr(customer.createdAt)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Spent", value: customer.totalSpend != null ? `${customer.totalSpend.toFixed(3)} KWD` : "—" },
          { label: "Bookings", value: String(customer.bookingCount) },
          { label: "Orders", value: String(customer.orderCount) },
          { label: "Gift card", value: customer.giftCardBalance != null ? `${customer.giftCardBalance.toFixed(3)} KWD` : "—" },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-card border border-black/5 shadow-sm p-5">
            <p className="font-display text-2xl font-normal text-gray-900">{s.value}</p>
            <p className="font-ui text-xs font-normal uppercase tracking-wide mt-1" style={{ color: TOKEN.oliveUi }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Main two-column */}
      <div className="flex gap-4 items-start">

        {/* Left: tabs */}
        <div className="flex-1 min-w-0 bg-white rounded-card border border-black/5 shadow-sm">
          <div className="flex border-b border-black/5 px-2 overflow-x-auto">
            <TabBtn id="activity"  label="Activity" />
            <TabBtn id="bookings"  label="Bookings" count={bookings?.length} />
            <TabBtn id="orders"    label="Orders"   count={orders?.length} />
            <TabBtn id="artwork"   label="Artwork"  count={artwork?.length} />
            <TabBtn id="giftcards" label="Gift cards" />
          </div>

          <div className="p-6">

            {/* ── Activity tab ──────────────────────────────────────── */}
            {tab === "activity" && (
              activityLoading ? <Spinner /> : (
                <div className="space-y-5">
                  {/* Artwork waiting for pickup */}
                  {pendingArtwork.length > 0 && (
                    <div className="rounded-inner p-4" style={{ backgroundColor: TOKEN.warningSoft }}>
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="font-ui text-sm font-normal text-gray-900">Artwork waiting for pickup</p>
                          <p className="font-ui text-xs mt-0.5" style={{ color: TOKEN.warning }}>
                            {pendingArtwork.length} piece{pendingArtwork.length !== 1 ? "s" : ""} ready for collection
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2.5">
                        {pendingArtwork.map(a => (
                          <div key={a.id} className="flex items-center justify-between gap-3 bg-white rounded-tight p-3 border border-black/5">
                            <div className="min-w-0">
                              <p className="font-ui text-sm font-normal text-gray-900 truncate">{a.workshopTitle}</p>
                              <p className="font-ui text-xs mt-0.5" style={{ color: TOKEN.oliveUi }}>{dateStr(a.sessionStartTime)}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button onClick={() => markCollected(a.id)}
                                className="font-ui text-xs font-normal px-3 py-1.5 rounded-tight text-white hover:opacity-90 transition"
                                style={{ backgroundColor: TOKEN.dark }}>
                                Mark collected
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Activity timeline */}
                  {activity.length === 0 ? (
                    <EmptyState message="No activity recorded for this customer." />
                  ) : (
                    <div className="divide-y divide-black/5">
                      {activity.map((entry, i) => (
                        <div key={i} className="flex items-center gap-4 py-3.5">
                          <div className="w-8 h-8 rounded-inner flex items-center justify-center shrink-0"
                            style={{ backgroundColor: TOKEN.sunken, color: TOKEN.oliveUi }}>
                            {entry.kind === "booking" ? <IcoCalendar /> : <IcoBag />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-ui text-sm font-normal text-gray-900 truncate">{entry.label}</p>
                            <p className="font-ui text-xs mt-0.5" style={{ color: TOKEN.oliveUi }}>{dateStr(entry.date)}</p>
                          </div>
                          <div className="text-right shrink-0">
                            {entry.amount != null && entry.amount > 0 && (
                              <p className="font-display text-sm font-normal text-gray-900">{fmt(entry.amount)}</p>
                            )}
                            <Badge status={entry.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}

            {/* ── Bookings tab ──────────────────────────────────────── */}
            {tab === "bookings" && (
              bookingsLoading ? <Spinner /> :
              bookingsError   ? <ErrorMsg message={bookingsError} /> :
              !bookings || bookings.length === 0 ? <EmptyState message="No bookings yet." /> : (
                <div className="divide-y divide-black/5">
                  {bookings.map(b => (
                    <div key={b.id} className="flex items-center gap-4 py-3.5">
                      <div className="w-8 h-8 rounded-inner flex items-center justify-center shrink-0"
                        style={{ backgroundColor: TOKEN.sunken, color: TOKEN.oliveUi }}>
                        <IcoCalendar />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-ui text-sm font-normal text-gray-900 truncate">{b.workshopTitle}</p>
                        <p className="font-ui text-xs mt-0.5" style={{ color: TOKEN.oliveUi }}>{dateStr(b.sessionStartTime)}</p>
                      </div>
                      <div className="text-right shrink-0">
                        {b.totalAmount > 0 && (
                          <p className="font-display text-sm font-normal text-gray-900">{fmt(b.totalAmount)}</p>
                        )}
                        <Badge status={b.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* ── Orders tab ────────────────────────────────────────── */}
            {tab === "orders" && (
              ordersLoading ? <Spinner /> :
              ordersError   ? <ErrorMsg message={ordersError} /> :
              !orders || orders.length === 0 ? <EmptyState message="No shop orders yet." /> : (
                <div className="divide-y divide-black/5">
                  {orders.map(o => (
                    <div key={o.id} className="flex items-center gap-4 py-3.5">
                      <div className="w-8 h-8 rounded-inner flex items-center justify-center shrink-0"
                        style={{ backgroundColor: TOKEN.sunken, color: TOKEN.oliveUi }}>
                        <IcoBag />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-ui text-sm font-normal text-gray-900">Order #{o.id}</p>
                        <p className="font-ui text-xs mt-0.5" style={{ color: TOKEN.oliveUi }}>{dateStr(o.createdAt)}</p>
                      </div>
                      <div className="text-right shrink-0">
                        {o.totalAmount > 0 && (
                          <p className="font-display text-sm font-normal text-gray-900">{fmt(o.totalAmount)}</p>
                        )}
                        <Badge status={o.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* ── Artwork tab ───────────────────────────────────────── */}
            {tab === "artwork" && (
              artworkLoading ? <Spinner /> :
              artworkError   ? <ErrorMsg message={artworkError} /> :
              !artwork || artwork.length === 0 ? <EmptyState message="No artwork records for this customer." /> : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {artwork.map(a => {
                    const isPending = a.status === "Pending" || a.status === "Notified";
                    return (
                      <div key={a.id} className="rounded-inner border border-black/5 overflow-hidden">
                        <div className="aspect-square flex items-center justify-center rounded-inner"
                          style={{ backgroundColor: TOKEN.sunken }}>
                          <IcoArtwork />
                        </div>
                        <div className="p-3">
                          <p className="font-ui text-sm font-normal text-gray-900 truncate">{a.workshopTitle}</p>
                          <p className="font-ui text-xs mt-0.5" style={{ color: TOKEN.oliveUi }}>{dateStr(a.sessionStartTime)}</p>
                          <div className="flex items-center justify-between mt-2">
                            <Badge status={isPending ? "Pending" : a.status} />
                            {isPending && (
                              <button onClick={() => markCollected(a.id)}
                                className="font-ui text-xs px-2 py-0.5 rounded-tight text-white hover:opacity-80 transition"
                                style={{ backgroundColor: TOKEN.accent }}>
                                Mark collected
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}

            {/* ── Gift cards tab ────────────────────────────────────── */}
            {tab === "giftcards" && (
              <EmptyState message="No gift cards for this customer." />
            )}

          </div>
        </div>

        {/* Right sidebar */}
        <aside className="w-80 flex-shrink-0 space-y-4">

          {/* Notes */}
          <div className="bg-white rounded-card border border-black/5 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="font-ui text-xs font-normal uppercase tracking-[0.1em]" style={{ color: TOKEN.oliveUi }}>Notes</p>
            </div>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Add a private note…"
              rows={4}
              className="font-ui text-sm w-full bg-sunken rounded-inner px-3 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-accent/40 placeholder-gray-400 text-gray-800 border-0"
            />
            <button onClick={saveNotes} disabled={notesSaving}
              className="font-ui text-xs font-normal mt-2 px-3 py-1.5 rounded-tight text-white hover:opacity-90 transition disabled:opacity-50"
              style={{ backgroundColor: TOKEN.dark }}>
              {notesSaving ? "Saving…" : "Save note"}
            </button>
          </div>

          {/* Consent and messages */}
          <div className="bg-white rounded-card border border-black/5 shadow-sm p-5">
            <p className="font-ui text-xs font-normal uppercase tracking-[0.1em] mb-4" style={{ color: TOKEN.oliveUi }}>
              Consent and messages
            </p>
            <div className="space-y-4">
              {([
                { key: "photoConsent"    as const, label: "Photos in marketing",  desc: "May use artwork photos on social media" },
                { key: "emailConsent"    as const, label: "Email offers",          desc: "Promotional emails and announcements" },
                { key: "whatsAppConsent" as const, label: "WhatsApp reminders",   desc: "Bookings, confirmations and updates" },
              ]).map(item => (
                <div key={item.key} className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-ui text-sm font-normal text-gray-900">{item.label}</p>
                    <p className="font-ui text-xs mt-0.5" style={{ color: TOKEN.oliveUi }}>{item.desc}</p>
                  </div>
                  <Toggle value={consents[item.key]} onChange={v => toggleConsent(item.key, v)} />
                </div>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div className="bg-white rounded-card border border-black/5 shadow-sm p-5">
            <p className="font-ui text-xs font-normal uppercase tracking-[0.1em] mb-3" style={{ color: TOKEN.oliveUi }}>Tags</p>
            <div className="flex flex-wrap gap-2">
              {tags.map(tag => (
                <span key={tag} className="font-ui text-xs px-2.5 py-1 rounded-pill bg-sunken text-brand font-normal">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <PermissionsPanel role={customer.role} />

        </aside>
      </div>
    </div>
  );
}
