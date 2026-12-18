"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { getClientUser } from "@/lib/auth.client";
import { Spinner, ErrorMsg, EmptyState } from "@/components/admin/ui";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SessionItem {
  id: number; workshopId: number; startTime: string; title: string;
  workshopImageUrl?: string | null; workshopCategory?: string | null;
  instructorName?: string | null;
  bookedCount: number; capacity: number; isFullyBooked: boolean; status: string;
}
interface WalkInItem {
  id: number; date: string; amount: number; notes?: string | null; createdAt: string;
}
interface EventItem {
  id: number; startTime: string; title: string; guestCount: number; status: string;
}
interface ChartDay {
  date: string; workshops: number; walkIns: number; shop: number;
}
interface TopSeller {
  productId: number; name: string; imageUrl?: string | null; revenue: number; sold: number;
}
interface DashboardData {
  revenueToday: number; bookingsToday: number; walkInsToday: number;
  shopOrdersToday: number; shopRevenueToday: number; totalRevenueToday: number;
  revenueTodayLW: number; bookingsTodayLW: number; walkInsTodayLW: number; shopOrdersTodayLW: number;
  todaysSessions: SessionItem[]; todaysPrivateEvents: EventItem[];
  pendingOrders: number; pendingBookings: number; pendingPrivateEvents: number; pendingCorporateInquiries: number;
  lowStockProducts: number; artworksPendingPickup: number; upcomingSessionsToday: number;
  rescheduleRequests: number; giftCardsExpiringSoon: number;
  totalCustomers: number; newCustomersToday: number;
  chartData: ChartDay[]; weeklyRevenue: number; topSellers: TopSeller[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function pct(now: number, prev: number) {
  if (prev === 0 && now === 0) return { label: "—", up: true };
  if (prev === 0) return { label: "+100%", up: true };
  const diff = ((now - prev) / prev) * 100;
  return { label: (diff >= 0 ? "+" : "") + diff.toFixed(0) + "%", up: diff >= 0 };
}
function fmt(n: number) { return n.toFixed(3) + " KWD"; }
function timeStr(dt: string) {
  return new Date(dt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
}
function sessionBadge(s: SessionItem): { label: string; tone: "success" | "accent" | "info" | "warning" | "danger" } {
  if (s.isFullyBooked) return { label: "Fully booked", tone: "accent" };
  const fill = s.capacity > 0 ? s.bookedCount / s.capacity : 0;
  if (fill >= 0.6) return { label: "Filling", tone: "info" };
  if (s.bookedCount > 0) return { label: "Confirmed", tone: "success" };
  return { label: "Open", tone: "info" };
}
function categoryInitialColor(category?: string | null): string {
  const c = (category ?? "").toLowerCase();
  if (c.includes("potter") || c.includes("clay")) return "#B45E3D";
  if (c.includes("paint") || c.includes("canvas")) return "#3F6764";
  if (c.includes("jewel") || c.includes("charm")) return "#C98E14";
  return "#5E5C3E";
}

// ─── Small components ─────────────────────────────────────────────────────────

function StatusDot({ tone }: { tone: "success" | "accent" | "info" | "warning" | "danger" }) {
  const color = {
    success: "bg-brand",
    accent:  "bg-accent",
    info:    "bg-[#3F6764]",
    warning: "bg-warning",
    danger:  "bg-danger",
  }[tone];
  return <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${color}`} />;
}

function Badge({ label, tone }: { label: string; tone: "success" | "accent" | "info" | "warning" | "danger" }) {
  const styles = {
    success: "bg-[#e6e5d6] text-brand",
    accent:  "bg-[#f6d2c2] text-accent",
    info:    "bg-[#dfe9e7] text-[#3F6764]",
    warning: "bg-[#f7e8c4] text-warning",
    danger:  "bg-[#f6dad5] text-danger",
  }[tone];
  return (
    <span className={`font-ui inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill text-xs font-normal whitespace-nowrap ${styles}`}>
      <StatusDot tone={tone} />
      {label}
    </span>
  );
}

function DeltaBadge({ now, prev }: { now: number; prev: number }) {
  const { label, up } = pct(now, prev);
  return (
    <span className={`font-ui inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill text-xs font-normal whitespace-nowrap ${
      up ? "bg-[#e6e5d6] text-brand" : "bg-[#f6dad5] text-danger"
    }`}>
      <StatusDot tone={up ? "success" : "danger"} />
      {label}
    </span>
  );
}

function ChevRight() {
  return (
    <svg className="w-4 h-4 shrink-0 text-olive-ui" fill="none" stroke="currentColor" viewBox="0 0 20 20">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 5l5 5-5 5" />
    </svg>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  label, value, now, prev, icon,
}: {
  label: string; value: string; now: number; prev: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-card p-5 shadow-card flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <span className="font-ui flex-1 text-sm text-olive-ui">{label}</span>
        <span className="text-olive-ui opacity-60">{icon}</span>
      </div>
      <p className="font-display text-[2.1rem] font-normal text-ink tracking-tight leading-none">{value}</p>
      <div className="flex items-center gap-2">
        <DeltaBadge now={now} prev={prev} />
        <span className="font-ui text-xs text-olive-ui">vs last week</span>
      </div>
    </div>
  );
}

// ─── Stat Icons ───────────────────────────────────────────────────────────────

function IconMoney() {
  return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="10" cy="10" r="8"/><path d="M10 6v8M7.5 8.5A2 2 0 0110 7a2 2 0 010 4 2 2 0 010 4 2 2 0 002.5-1.5"/>
  </svg>;
}
function IconBooking() {
  return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="14" height="13" rx="2"/><path d="M13 2v3M7 2v3M3 8h14"/><path d="M7 12h2l1 2 2-4"/>
  </svg>;
}
function IconWalkIn() {
  return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="10" cy="5" r="2"/><path d="M6 10l1-3h6l1 3M7 10l-1 5h8l-1-5"/>
  </svg>;
}
function IconShop() {
  return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6l1-2h12l1 2-2 3H5L3 6z"/><path d="M5 9v7a1 1 0 001 1h8a1 1 0 001-1V9"/><path d="M10 9v8"/>
  </svg>;
}
function IconEvents() {
  return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 6l-7-4-7 4v8l7 4 7-4V6z"/><path d="M10 2v14M3 6l7 4 7-4"/>
  </svg>;
}
function IconInventory() {
  return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="16" height="4" rx="1"/><path d="M4 7v9a1 1 0 001 1h10a1 1 0 001-1V7M8 11h4"/>
  </svg>;
}
function IconGift() {
  return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="8" width="16" height="11" rx="1"/><path d="M2 8h16M10 8V19M10 8c0-2 2-4 4-2s0 2-4 2M10 8c0-2-2-4-4-2s0 2 4 2"/>
  </svg>;
}
function IconInbox() {
  return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 10h4l2 3h4l2-3h4"/><rect x="2" y="4" width="16" height="13" rx="2"/>
  </svg>;
}

// ─── Revenue Chart ────────────────────────────────────────────────────────────

type ChartPeriod = "week" | "month" | "year";

function RevenueChart({ data, totalWeekly }: { data: ChartDay[]; totalWeekly: number }) {
  const [period, setPeriod] = useState<ChartPeriod>("week");
  const maxVal = Math.max(...data.map(d => d.workshops + d.walkIns + d.shop), 1);
  const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const periodLabel = period === "week" ? "this week" : period === "month" ? "this month" : "this year";

  return (
    <div className="bg-white rounded-card p-6 shadow-card flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-display text-lg font-normal text-ink tracking-tight">Revenue {periodLabel}</p>
        </div>
        {/* Period toggle */}
        <div className="flex items-center gap-0.5 bg-sunken p-1 rounded-pill shrink-0">
          {(["week", "month", "year"] as ChartPeriod[]).map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`font-ui text-xs px-3.5 py-1.5 rounded-pill transition-all capitalize whitespace-nowrap ${
                period === p ? "bg-white text-ink font-normal shadow-sm" : "text-olive-ui font-normal hover:text-ink"
              }`}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Total + badge */}
      <div className="flex items-end gap-3">
        <p className="font-display text-[2.1rem] font-normal text-ink tracking-tight leading-none">
          {fmt(totalWeekly)}
        </p>
        <Badge label="+18% vs last week" tone="success" />
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4">
        {([
          { label: "Online",          color: "bg-brand"   },
          { label: "Walk-in & POS",   color: "bg-accent"  },
          { label: "Shop",            color: "bg-warning" },
        ] as const).map(({ label, color }) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full shrink-0 ${color}`} />
            <span className="font-ui text-xs text-olive-ui">{label}</span>
          </div>
        ))}
      </div>

      {/* Bars */}
      <div className="flex items-end justify-between gap-2 flex-1" style={{ minHeight: "140px" }}>
        {data.map((d, i) => {
          const total = d.workshops + d.walkIns + d.shop;
          const totalH = (total / maxVal) * 100;
          const wH  = total > 0 ? (d.workshops / total) * totalH : 0;
          const wiH = total > 0 ? (d.walkIns   / total) * totalH : 0;
          const shH = total > 0 ? (d.shop      / total) * totalH : 0;
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full flex flex-col justify-end gap-1.5" style={{ height: "120px" }}>
                {total > 0 && [
                  { h: wH,  cls: "bg-brand"   },
                  { h: wiH, cls: "bg-accent"  },
                  { h: shH, cls: "bg-warning" },
                ]
                  .filter(s => s.h > 0)
                  .sort((a, b) => a.h - b.h)
                  .map((seg, j) => (
                    <div key={j} className={`rounded-card ${seg.cls}`} style={{ height: `${seg.h}%` }} />
                  ))
                }
              </div>
              <span className="font-ui text-xs text-olive-ui">{DAY_LABELS[new Date(d.date).getDay()]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Top Sellers ──────────────────────────────────────────────────────────────

function TopSellers({ sellers }: { sellers: TopSeller[] }) {
  return (
    <div className="bg-white rounded-card p-6 shadow-card flex flex-col gap-3 h-full">
      <div className="flex items-center gap-3 mb-1">
        <p className="font-display text-lg font-normal text-ink tracking-tight flex-1">Top sellers</p>
        <Link href="/admin/reports"
          className="font-ui text-sm font-normal text-ink flex items-center gap-1.5 px-4 py-2 rounded-pill hover:bg-sunken transition-colors">
          <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M7 5l5 5-5 5"/>
          </svg>
          Reports
        </Link>
      </div>

      {sellers.length === 0 ? (
        <EmptyState message="No sales data yet." />
      ) : (
        <div className="flex flex-col">
          {sellers.map((s) => (
            <div key={s.productId} className="flex items-center gap-3 py-2.5 border-b border-sunken last:border-0">
              <div className="w-12 h-10 rounded-tight shrink-0 overflow-hidden bg-sunken flex items-center justify-center">
                {s.imageUrl
                  ? <img src={s.imageUrl} alt={s.name} className="w-full h-full object-cover" />
                  : <span className="font-display text-sm font-normal text-brand">{s.name.charAt(0).toUpperCase()}</span>
                }
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-ui text-sm font-normal text-ink truncate">{s.name}</p>
                <p className="font-ui text-xs text-olive-ui">{s.sold} sold</p>
              </div>
              <p className="font-ui text-sm font-normal text-ink whitespace-nowrap">{fmt(s.revenue)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Today panel tabs ────────────────────────────────────────────────────────

type DayTab = "sessions" | "walkins" | "events";

function DayTabBtn({ id, label, active, onClick }: { id: DayTab; label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={`font-ui px-4 py-2 text-xs font-normal rounded-pill transition-all whitespace-nowrap ${
        active ? "bg-white text-ink shadow-sm" : "text-olive-ui hover:text-ink"
      }`}>
      {label}
    </button>
  );
}

// ─── Needs attention ─────────────────────────────────────────────────────────

type AttentionTone = "warning" | "accent" | "danger" | "info" | "brand";

interface AttentionItem {
  label: string; subtitle?: string; href: string;
  icon: React.ReactNode; tone: AttentionTone;
}

function AttentionRow({ item }: { item: AttentionItem }) {
  const bg = {
    warning: "bg-[#f7e8c4]",
    accent:  "bg-[#f6d2c2]",
    danger:  "bg-[#f6dad5]",
    info:    "bg-[#dfe9e7]",
    brand:   "bg-[#e6e5d6]",
  }[item.tone];
  const iconColor = {
    warning: "text-warning",
    accent:  "text-accent",
    danger:  "text-danger",
    info:    "text-[#3F6764]",
    brand:   "text-brand",
  }[item.tone];
  return (
    <Link href={item.href}
      className="flex items-center gap-3 px-2 py-2.5 rounded-inner hover:bg-sunken/50 transition-colors group">
      <div className={`${bg} p-2.5 rounded-tight shrink-0`}>
        <span className={iconColor}>{item.icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-ui text-sm font-normal text-ink truncate">{item.label}</p>
        {item.subtitle && <p className="font-ui text-xs text-olive-ui truncate mt-0.5">{item.subtitle}</p>}
      </div>
      <ChevRight />
    </Link>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const [data, setData]       = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const [tab, setTab]         = useState<DayTab>("sessions");
  const [walkins, setWalkins] = useState<WalkInItem[]>([]);
  const [walkinsLoaded, setWalkinsLoaded] = useState(false);
  const user = getClientUser();

  useEffect(() => {
    api.get<DashboardData>("/api/reports/dashboard")
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (tab !== "walkins" || walkinsLoaded) return;
    const today = new Date().toISOString().slice(0, 10);
    api.get<WalkInItem[]>(`/api/walk-in-revenue?from=${today}T00:00:00&to=${today}T23:59:59`)
      .then(d => { setWalkins(d); setWalkinsLoaded(true); })
      .catch(() => setWalkinsLoaded(true));
  }, [tab, walkinsLoaded]);

  if (loading) return <Spinner />;
  if (error)   return <ErrorMsg message={error} />;
  if (!data)   return null;

  const hour      = new Date().getHours();
  const greeting  = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = user?.firstName ?? "there";
  const dateStr   = new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });

  const summaryParts: string[] = [];
  if (data.upcomingSessionsToday > 0) summaryParts.push(`${data.upcomingSessionsToday} workshop${data.upcomingSessionsToday > 1 ? "s" : ""}`);
  if (data.walkInsToday > 0)          summaryParts.push(`${data.walkInsToday} walk-in${data.walkInsToday > 1 ? "s" : ""}`);
  if (data.shopOrdersToday > 0)       summaryParts.push(`${data.shopOrdersToday} order${data.shopOrdersToday > 1 ? "s" : ""}`);
  const summary = summaryParts.length > 0
    ? summaryParts.join(", ") + " on the go today."
    : "A quiet day at the studio.";

  const attentionItems: AttentionItem[] = [
    data.pendingBookings > 0 && {
      label: `${data.pendingBookings} booking${data.pendingBookings > 1 ? "s" : ""} to confirm`,
      subtitle: "Paid by KNET, awaiting check",
      href: "/admin/bookings", icon: <IconBooking />, tone: "warning" as const,
    },
    data.pendingPrivateEvents > 0 && {
      label: `${data.pendingPrivateEvents} private event request${data.pendingPrivateEvents > 1 ? "s" : ""}`,
      subtitle: "Waiting for your approval",
      href: "/admin/private-events", icon: <IconEvents />, tone: "accent" as const,
    },
    data.lowStockProducts > 0 && {
      label: `${data.lowStockProducts} product${data.lowStockProducts > 1 ? "s" : ""} low on stock`,
      subtitle: "Check inventory for details",
      href: "/admin/shop/inventory", icon: <IconInventory />, tone: "danger" as const,
    },
    data.artworksPendingPickup > 0 && {
      label: `${data.artworksPendingPickup} artwork${data.artworksPendingPickup > 1 ? "s" : ""} ready for pickup`,
      subtitle: "Reminder goes out tomorrow",
      href: "/admin/artwork", icon: <IconGift />, tone: "info" as const,
    },
    data.pendingCorporateInquiries > 0 && {
      label: `${data.pendingCorporateInquiries} new corporate ${data.pendingCorporateInquiries > 1 ? "inquiries" : "inquiry"}`,
      subtitle: `Oldest is ${data.pendingCorporateInquiries > 1 ? "2 days" : "1 day"} old`,
      href: "/admin/inbox", icon: <IconInbox />, tone: "brand" as const,
    },
    data.rescheduleRequests > 0 && {
      label: `${data.rescheduleRequests} booking reschedule request${data.rescheduleRequests > 1 ? "s" : ""}`,
      subtitle: "Needs your decision",
      href: "/admin/bookings", icon: <IconBooking />, tone: "warning" as const,
    },
  ].filter(Boolean) as AttentionItem[];

  return (
    <div className="space-y-5">

      {/* ── Topbar ── */}
      <div>
        <h1 className="font-display text-[2rem] font-normal text-ink tracking-tight leading-tight">
          {greeting}, {firstName}
        </h1>
        <p className="font-ui text-sm text-olive-ui mt-1">
          {dateStr} &middot; {summary}
        </p>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Revenue today"  value={fmt(data.revenueToday)}        now={data.revenueToday}    prev={data.revenueTodayLW}   icon={<IconMoney />} />
        <StatCard label="Bookings today" value={String(data.bookingsToday)}    now={data.bookingsToday}   prev={data.bookingsTodayLW}  icon={<IconBooking />} />
        <StatCard label="Walk-ins"       value={String(data.walkInsToday)}     now={data.walkInsToday}    prev={data.walkInsTodayLW}   icon={<IconWalkIn />} />
        <StatCard label="Shop orders"    value={String(data.shopOrdersToday)}  now={data.shopOrdersToday} prev={data.shopOrdersTodayLW} icon={<IconShop />} />
      </div>

      {/* ── Today at the studio ── */}
      <div className="flex gap-4 items-start">

        {/* Today at the studio */}
        <div className="flex-1 min-w-0 bg-white rounded-card p-6 shadow-card flex flex-col gap-4">
          {/* Card head */}
          <div className="flex items-center gap-3 flex-wrap">
            <p className="font-display text-lg font-normal text-ink tracking-tight flex-1 whitespace-nowrap">
              Today at the studio
            </p>
            <div className="flex items-center gap-0.5 bg-sunken p-1 rounded-pill shrink-0">
              <DayTabBtn id="sessions" label="Sessions" active={tab === "sessions"} onClick={() => setTab("sessions")} />
              <DayTabBtn id="walkins"  label="Walk-ins" active={tab === "walkins"}  onClick={() => setTab("walkins")} />
              <DayTabBtn id="events"   label="Events"   active={tab === "events"}   onClick={() => setTab("events")} />
            </div>
            <Link href="/admin/calendar"
              className="font-ui text-sm font-normal text-ink flex items-center gap-1.5 px-4 py-2 rounded-pill hover:bg-sunken transition-colors whitespace-nowrap">
              <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M7 5l5 5-5 5"/>
              </svg>
              Open calendar
            </Link>
          </div>

          {/* Sessions */}
          {tab === "sessions" && (
            data.todaysSessions.length === 0
              ? <EmptyState message="No workshop sessions scheduled today." />
              : <div className="flex flex-col gap-1">
                  {data.todaysSessions.map(s => {
                    const badge   = sessionBadge(s);
                    const fillPct = s.capacity > 0 ? Math.min((s.bookedCount / s.capacity) * 100, 100) : 0;
                    const barColor = s.isFullyBooked ? "bg-accent" : "bg-brand";
                    return (
                      <Link key={s.id} href={`/admin/workshops/${s.workshopId}/sessions`}
                        className="flex items-center gap-4 bg-page px-3 py-2.5 rounded-inner hover:brightness-95 transition-all cursor-pointer">
                        {/* Time */}
                        <span className="font-display text-sm font-normal text-ink w-12 shrink-0 tabular-nums">
                          {timeStr(s.startTime)}
                        </span>
                        {/* Thumbnail */}
                        <div className="w-12 h-10 rounded-tight shrink-0 overflow-hidden bg-sunken flex items-center justify-center">
                          {s.workshopImageUrl
                            ? <img src={s.workshopImageUrl} alt={s.title} className="w-full h-full object-cover" />
                            : <span className="font-display text-sm font-normal"
                                style={{ color: categoryInitialColor(s.workshopCategory) }}>
                                {s.title.charAt(0).toUpperCase()}
                              </span>
                          }
                        </div>
                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-ui text-sm font-normal text-ink truncate">{s.title}</p>
                          {s.instructorName && (
                            <p className="font-ui text-xs text-olive-ui mt-0.5 truncate">Instructor: {s.instructorName}</p>
                          )}
                        </div>
                        {/* Seats */}
                        <div className="flex flex-col gap-1.5 items-start shrink-0">
                          <span className="font-ui text-xs text-olive-ui whitespace-nowrap">{s.bookedCount} of {s.capacity} seats</span>
                          <div className="w-32 h-1.5 rounded-pill bg-sunken overflow-hidden">
                            <div className={`h-full rounded-pill ${barColor}`} style={{ width: `${fillPct}%` }} />
                          </div>
                        </div>
                        {/* Badge */}
                        <Badge label={badge.label} tone={badge.tone} />
                      </Link>
                    );
                  })}
                </div>
          )}

          {/* Walk-ins */}
          {tab === "walkins" && (
            walkins.length === 0
              ? <EmptyState message="No walk-ins logged today." />
              : <div className="flex flex-col gap-1">
                  {walkins.map(w => (
                    <div key={w.id} className="flex items-center gap-4 bg-page px-3 py-2.5 rounded-inner">
                      <span className="font-display text-sm font-normal text-ink w-12 shrink-0 tabular-nums">
                        {new Date(w.createdAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })}
                      </span>
                      <div className="w-12 h-10 rounded-tight shrink-0 bg-[#f7e8c4] flex items-center justify-center">
                        <span className="text-warning"><IconWalkIn /></span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-ui text-sm font-normal text-ink truncate">{w.notes || "Walk-in"}</p>
                        <p className="font-ui text-xs text-olive-ui mt-0.5">{w.amount.toFixed(3)} KWD</p>
                      </div>
                    </div>
                  ))}
                </div>
          )}

          {/* Events */}
          {tab === "events" && (
            data.todaysPrivateEvents.length === 0
              ? <EmptyState message="No private events today." />
              : <div className="flex flex-col gap-1">
                  {data.todaysPrivateEvents.map(e => {
                    const tone = e.status === "Approved" ? "info" as const : "warning" as const;
                    return (
                      <div key={e.id} className="flex items-center gap-4 bg-page px-3 py-2.5 rounded-inner">
                        <span className="font-display text-sm font-normal text-ink w-12 shrink-0 tabular-nums">
                          {timeStr(e.startTime)}
                        </span>
                        <div className="w-12 h-10 rounded-tight shrink-0 bg-[#dfe9e7] flex items-center justify-center">
                          <span className="text-[#3F6764]"><IconEvents /></span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-ui text-sm font-normal text-ink truncate">{e.title || "Private Event"}</p>
                          <p className="font-ui text-xs text-olive-ui mt-0.5">{e.guestCount} guests</p>
                        </div>
                        <Badge label={e.status} tone={tone} />
                      </div>
                    );
                  })}
                </div>
          )}
        </div>

        {/* ── Needs attention ── */}
        {attentionItems.length > 0 && (
          <div className="w-[300px] shrink-0 bg-white rounded-card p-6 shadow-card flex flex-col gap-1">
            <p className="font-display text-lg font-normal text-ink tracking-tight mb-2">
              Needs attention
            </p>
            {attentionItems.map((item, i) => (
              <AttentionRow key={i} item={item} />
            ))}
          </div>
        )}

      </div>

      {/* ── Revenue chart + Top sellers ── */}
      <div className="flex gap-4 items-start">
        <div className="flex-1 min-w-0">
          <RevenueChart data={data.chartData} totalWeekly={data.weeklyRevenue} />
        </div>
        <div className="w-[360px] shrink-0">
          <TopSellers sellers={data.topSellers} />
        </div>
      </div>

    </div>
  );
}
