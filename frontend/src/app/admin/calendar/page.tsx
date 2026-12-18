"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Spinner, ErrorMsg, Button } from "@/components/admin/ui";

interface CalSession {
  id: number; workshopId: number; workshopTitle: string;
  startTime: string; endTime: string; capacity: number; bookedCount: number;
  availableSpots: number; isFullyBooked: boolean; status: string;
  cancellationReason?: string;
}
interface PrivateEvent {
  id: number; contactName: string; eventType: string; preferredDate: string;
  guestCount: number; status: string;
}
interface BlockedDate { id: number; date: string; reason?: string; }
interface WalkInEntry { id: number; date: string; amount: number; notes?: string | null; createdAt: string; }

type Filter = "all" | "workshops" | "events" | "blocked" | "walkins";

const HOUR_START = 9;
const HOUR_END   = 22;
const HOUR_H     = 56;
const GRID_H     = (HOUR_END - HOUR_START) * HOUR_H;
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const T = {
  accent:  "#B8721F",
  olive:   "#857D71",
  warning: "#C98E14",
  info:    "#3F6764",
  brand:   "#6B6250",
  danger:  "#B3261E",
  sunken:  "#EDE8E0",
};

function getWeekStart(d: Date): Date {
  const clone = new Date(d);
  const dow = clone.getDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  clone.setDate(clone.getDate() + diff);
  clone.setHours(0, 0, 0, 0);
  return clone;
}

function getWeekDays(ws: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ws); d.setDate(ws.getDate() + i); return d;
  });
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function dateToTop(dt: Date): number {
  return (dt.getHours() + dt.getMinutes() / 60 - HOUR_START) * HOUR_H;
}

function dateToHeight(start: Date, end: Date): number {
  return Math.max(((end.getTime() - start.getTime()) / 3_600_000) * HOUR_H, 28);
}

function fmtTime(d: Date) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function fmtWeek(ws: Date): string {
  const we = new Date(ws); we.setDate(ws.getDate() + 6);
  const o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  return `${ws.toLocaleDateString("en-GB", o)} – ${we.toLocaleDateString("en-GB", { ...o, year: "numeric" })}`;
}

function sessionColors(s: CalSession) {
  if (s.isFullyBooked) return { bg: "rgba(179,38,30,0.09)",  border: T.danger,  text: T.danger };
  const fill = s.capacity > 0 ? s.bookedCount / s.capacity : 0;
  if (fill >= 0.7)    return { bg: "rgba(201,142,20,0.09)", border: T.warning, text: "#7A5600" };
  return                     { bg: "rgba(184,114,31,0.09)", border: T.accent,  text: "#7A4A00" };
}

function eventColors(status: string) {
  if (status === "Approved" || status === "Paid" || status === "Completed")
    return { bg: "rgba(63,103,100,0.1)", border: T.info,  text: "#1D4A47" };
  return   { bg: "rgba(201,142,20,0.09)", border: T.warning, text: "#7A5600" };
}

interface PopoverPos { x: number; y: number; }

function fmtPopoverHeader(s: CalSession): string {
  const start = new Date(s.startTime);
  const end   = new Date(s.endTime);
  const day   = start.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const t1    = start.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
  const t2    = end.toLocaleTimeString("en-GB",   { hour: "numeric", minute: "2-digit", hour12: true });
  return `${day} · ${t1} – ${t2}`;
}

function SessionPopover({ session, pos, onClose }: { session: CalSession; pos: PopoverPos; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const c = sessionColors(session);
  const leftEdge = Math.min(pos.x, (typeof window !== "undefined" ? window.innerWidth : 1200) - 348);
  const topEdge  = Math.min(pos.y, (typeof window !== "undefined" ? window.innerHeight : 800) - 280);
  const statusLabel = session.isFullyBooked ? "Full" : session.status;
  const spotsLeft   = session.availableSpots;
  const fill        = session.capacity > 0 ? session.bookedCount / session.capacity : 0;
  const fillPct     = Math.round(fill * 100);

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div ref={ref}
        className="fixed z-50 bg-white rounded-card shadow-2xl border border-black/8 w-80 overflow-hidden"
        style={{ left: leftEdge, top: topEdge }}
        onClick={e => e.stopPropagation()}>
        <div className="h-1 w-full" style={{ backgroundColor: c.border }} />
        <div className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-ui text-[10px] font-normal uppercase tracking-[0.08em] px-2 py-0.5 rounded-pill"
              style={{ backgroundColor: `${c.border}18`, color: c.border }}>
              Workshop
            </span>
            <span className="font-ui text-xs text-gray-500">{fmtPopoverHeader(session)}</span>
          </div>
          <p className="font-display text-[17px] font-normal text-gray-900 leading-snug mb-4">
            {session.workshopTitle}
          </p>
          <div className="flex items-center gap-2 mb-2">
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-gray-400">
              <path d="M17 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="3" />
            </svg>
            <span className="font-ui text-xs text-gray-700">
              {session.bookedCount} of {session.capacity} seats
              {session.isFullyBooked ? " · Fully booked" : spotsLeft > 0 ? ` · ${spotsLeft} spot${spotsLeft !== 1 ? "s" : ""} left` : ""}
            </span>
          </div>
          <div className="h-1.5 rounded-pill overflow-hidden mb-4" style={{ backgroundColor: "rgba(0,0,0,0.07)" }}>
            <div className="h-full rounded-pill transition-all" style={{ width: `${fillPct}%`, backgroundColor: c.border }} />
          </div>
          <div className="mb-5">
            <span className="font-ui text-[10px] font-normal uppercase tracking-[0.07em] px-2 py-0.5 rounded-mark"
              style={{
                backgroundColor: session.isFullyBooked ? "rgba(179,38,30,0.09)" : fill >= 0.7 ? "rgba(201,142,20,0.09)" : "rgba(184,114,31,0.09)",
                color: c.text,
              }}>
              {statusLabel}
            </span>
          </div>
          <div className="flex gap-2">
            <Link href={`/admin/sessions/${session.id}/bookings`} className="flex-1" onClick={onClose}>
              <button className="w-full font-ui text-sm font-normal py-2 rounded-tight border border-black/10 hover:bg-sunken transition text-gray-700">
                Open roster
              </button>
            </Link>
            <Link href={`/admin/sessions/${session.id}/edit`} className="flex-1" onClick={onClose}>
              <button className="w-full font-ui text-sm font-normal py-2 rounded-tight transition text-white"
                style={{ backgroundColor: T.accent }}>
                Reschedule
              </button>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default function CalendarPage() {
  const [weekStart,       setWeekStart]       = useState(() => getWeekStart(new Date()));
  const [sessions,        setSessions]        = useState<CalSession[]>([]);
  const [peEvents,        setPeEvents]        = useState<PrivateEvent[]>([]);
  const [blocked,         setBlocked]         = useState<BlockedDate[]>([]);
  const [walkins,         setWalkins]         = useState<WalkInEntry[]>([]);
  const [loading,         setLoading]         = useState(false);
  const [error,           setError]           = useState("");
  const [filter,          setFilter]          = useState<Filter>("all");
  const [view,            setView]            = useState<"day" | "week" | "month">("week");
  const [selectedSession, setSelectedSession] = useState<CalSession | null>(null);
  const [popoverPos,      setPopoverPos]      = useState<PopoverPos | null>(null);

  const days = getWeekDays(weekStart);

  function openPopover(e: React.MouseEvent, s: CalSession) {
    e.stopPropagation(); setSelectedSession(s);
    setPopoverPos({ x: e.clientX + 12, y: e.clientY - 40 });
  }
  function closePopover() { setSelectedSession(null); setPopoverPos(null); }

  function load() {
    setLoading(true); setError("");
    const from   = weekStart.toISOString();
    const to     = new Date(weekStart.getTime() + 7 * 86_400_000).toISOString();
    const wiFrom = weekStart.toISOString().slice(0, 10) + "T00:00:00";
    const wiTo   = new Date(weekStart.getTime() + 6 * 86_400_000).toISOString().slice(0, 10) + "T23:59:59";
    Promise.allSettled([
      api.get<CalSession[]>(`/api/sessions/upcoming?from=${from}&to=${to}`),
      api.get<PrivateEvent[]>("/api/private-events"),
      api.get<BlockedDate[]>("/api/blocked-dates"),
      api.get<WalkInEntry[]>(`/api/walk-in-revenue?from=${wiFrom}&to=${wiTo}`),
    ]).then(([sr, er, br, wr]) => {
      if (sr.status === "fulfilled") setSessions(sr.value ?? []);
      if (er.status === "fulfilled") setPeEvents(er.value ?? []);
      if (br.status === "fulfilled") setBlocked(br.value ?? []);
      if (wr.status === "fulfilled") setWalkins(wr.value ?? []);
      const errors = [sr, er, br, wr].filter(r => r.status === "rejected") as PromiseRejectedResult[];
      if (errors.length === 4) setError(errors[0].reason?.message ?? "Failed to load calendar");
    }).finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [weekStart]);

  function prevWeek() { const d = new Date(weekStart); d.setDate(d.getDate() - 7); setWeekStart(d); }
  function nextWeek() { const d = new Date(weekStart); d.setDate(d.getDate() + 7); setWeekStart(d); }
  function goToday()  { setWeekStart(getWeekStart(new Date())); }

  const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);

  const showSessions = filter === "all" || filter === "workshops";
  const showEvents   = filter === "all" || filter === "events";
  const showBlocked  = filter === "all" || filter === "blocked";
  const showWalkins  = filter === "all" || filter === "walkins";

  const hasAllDayRow = showEvents && peEvents.some(e => days.some(d => isSameDay(new Date(e.preferredDate), d)));

  return (
    <div className="flex flex-col" style={{ height: "calc(100vh - 112px)" }}>
      <div className="flex items-start justify-between mb-4 shrink-0">
        <div>
          <h1 className="font-display text-2xl font-normal text-gray-900">Calendar</h1>
          <p className="font-ui text-sm mt-0.5" style={{ color: T.olive }}>
            {fmtWeek(weekStart)} · Bookings, events and blocked time at a glance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/blocked-dates">
            <Button variant="secondary" size="sm">Block time</Button>
          </Link>
          <Link href="/admin/bookings">
            <Button size="sm">+ New booking</Button>
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-3 mb-4 shrink-0 flex-wrap">
        <div className="flex items-center gap-1">
          <button onClick={prevWeek} className="w-8 h-8 flex items-center justify-center rounded-tight hover:bg-sunken text-gray-500 transition">
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M13 5l-5 5 5 5" /></svg>
          </button>
          <button onClick={nextWeek} className="w-8 h-8 flex items-center justify-center rounded-tight hover:bg-sunken text-gray-500 transition">
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 5l5 5-5 5" /></svg>
          </button>
          <span className="font-ui text-sm font-normal text-gray-900 mx-1 min-w-[180px]">{fmtWeek(weekStart)}</span>
          <button onClick={goToday} className="font-ui text-xs font-normal px-3 py-1.5 rounded-tight border border-black/10 hover:bg-sunken transition">Today</button>
        </div>

        <div className="flex gap-1.5 flex-1">
          {(["all", "workshops", "events", "blocked", "walkins"] as Filter[]).map(f => {
            const active = filter === f;
            const isWalkin = f === "walkins";
            return (
              <button key={f} type="button" onClick={() => setFilter(f)}
                className={`font-ui text-xs font-normal px-3 py-1.5 rounded-pill transition border ${
                  active
                    ? isWalkin ? "bg-warning/20 text-warning border-warning/40" : "bg-ink text-white border-transparent"
                    : "bg-sunken text-gray-600 hover:bg-black/10 border-transparent"
                }`}>
                {f === "all" ? "All" : f === "workshops" ? "Workshops" : f === "events" ? "Private events" : f === "blocked" ? "Blocked" : "Walk-ins"}
              </button>
            );
          })}
        </div>

        <div className="flex gap-0.5 p-1 bg-sunken rounded-tight">
          {(["day", "week", "month"] as const).map(v => (
            <button key={v} type="button" onClick={() => setView(v)}
              className={`font-ui text-xs font-normal px-3 py-1.5 rounded-mark capitalize transition ${view === v ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>{v}</button>
          ))}
        </div>
      </div>

      {error && <ErrorMsg message={error} />}
      {selectedSession && popoverPos && <SessionPopover session={selectedSession} pos={popoverPos} onClose={closePopover} />}

      {loading ? <Spinner /> : (
        <div className="flex-1 bg-white rounded-card border border-black/5 overflow-hidden flex flex-col min-h-0">

          {/* Day headers */}
          <div className="flex border-b border-black/5 shrink-0">
            <div className="w-14 shrink-0 border-r border-black/5" />
            {days.map((day, i) => {
              const today     = isSameDay(day, new Date());
              const isBlocked = showBlocked && blocked.some(b => isSameDay(new Date(b.date + "T00:00:00"), day));
              return (
                <div key={i} className={`flex-1 flex flex-col items-center py-3 border-l border-black/5 ${isBlocked ? "bg-warning/[0.04]" : ""}`}>
                  <span className={`font-ui text-[10px] font-normal uppercase tracking-[0.08em] ${today ? "text-accent" : "text-gray-400"}`}>{DAY_LABELS[i]}</span>
                  <div className={`w-7 h-7 mt-0.5 rounded-full flex items-center justify-center ${today ? "bg-accent" : ""}`}>
                    <span className={`font-display text-sm font-normal ${today ? "text-white" : "text-gray-800"}`}>{day.getDate()}</span>
                  </div>
                  {isBlocked && <span className="font-ui text-[9px] font-normal mt-0.5" style={{ color: T.warning }}>Blocked</span>}
                </div>
              );
            })}
          </div>

          {/* All-day row: private events */}
          {hasAllDayRow && (
            <div className="flex border-b border-black/5 shrink-0">
              <div className="w-14 shrink-0 border-r border-black/5 flex items-center justify-center px-1">
                <span className="font-ui text-[9px] font-normal uppercase tracking-[0.06em] text-gray-400 text-center leading-tight">All<br />day</span>
              </div>
              {days.map((day, i) => {
                const dayEvents = peEvents.filter(e => isSameDay(new Date(e.preferredDate), day));
                return (
                  <div key={i} className="flex-1 border-l border-black/5 p-1 space-y-0.5 min-h-[28px]">
                    {dayEvents.map(e => {
                      const c = eventColors(e.status);
                      return (
                        <div key={e.id}
                          className="font-ui text-[10px] font-normal rounded-mark px-2 py-0.5 truncate"
                          style={{ backgroundColor: c.bg, color: c.text, borderLeft: `2px solid ${c.border}` }}>
                          {e.eventType} · {e.contactName}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {/* Scrollable time grid */}
          <div className="flex flex-1 overflow-y-auto min-h-0">
            <div className="w-14 shrink-0 relative border-r border-black/5" style={{ height: `${GRID_H}px` }}>
              {hours.map((h, i) => (
                <div key={h} className="absolute right-2 flex items-center" style={{ top: `${i * HOUR_H - 8}px`, height: "16px" }}>
                  <span className="font-ui text-[10px] text-gray-400 whitespace-nowrap">
                    {h === 12 ? "12 pm" : h < 12 ? `${h} am` : `${h - 12} pm`}
                  </span>
                </div>
              ))}
            </div>

            {days.map((day, di) => {
              const daySessions = showSessions ? sessions.filter(s => isSameDay(new Date(s.startTime), day)) : [];
              const dayWalkins  = showWalkins  ? walkins.filter(wi => isSameDay(new Date(wi.date + "T00:00:00"), day)) : [];
              const isBlocked   = showBlocked  && blocked.some(b => isSameDay(new Date(b.date + "T00:00:00"), day));

              return (
                <div key={di} className="flex-1 relative border-l border-black/5" style={{ height: `${GRID_H}px` }}>
                  {isBlocked && (
                    <div className="absolute inset-0 pointer-events-none z-0"
                      style={{ background: "repeating-linear-gradient(45deg,rgba(201,142,20,0.04) 0,rgba(201,142,20,0.04) 3px,transparent 3px,transparent 11px)" }} />
                  )}
                  {hours.map((_, i) => <div key={i} className="absolute left-0 right-0 border-t border-black/[0.04]" style={{ top: `${i * HOUR_H}px` }} />)}
                  {hours.map((_, i) => <div key={`h${i}`} className="absolute left-0 right-0 border-t border-dashed border-black/[0.03]" style={{ top: `${i * HOUR_H + HOUR_H / 2}px` }} />)}

                  {isSameDay(day, new Date()) && (() => {
                    const top = dateToTop(new Date());
                    if (top < 0 || top > GRID_H) return null;
                    return (
                      <div className="absolute left-0 right-0 z-20 pointer-events-none flex items-center" style={{ top: `${top}px` }}>
                        <div className="w-2 h-2 rounded-full -ml-1 shrink-0" style={{ backgroundColor: T.accent }} />
                        <div className="flex-1 h-px" style={{ backgroundColor: T.accent }} />
                      </div>
                    );
                  })()}

                  {daySessions.map(s => {
                    const start  = new Date(s.startTime);
                    const end    = new Date(s.endTime);
                    const top    = dateToTop(start);
                    const height = dateToHeight(start, end);
                    const c      = sessionColors(s);
                    const fill   = s.capacity > 0 ? s.bookedCount / s.capacity : 0;
                    if (top + height < 0 || top > GRID_H) return null;
                    return (
                      <div key={s.id} onClick={e => openPopover(e, s)}
                        className="absolute left-1 right-1 rounded-inner flex flex-col px-2 py-1.5 cursor-pointer hover:brightness-95 transition z-10 overflow-hidden"
                        style={{ top: `${Math.max(0, top)}px`, height: `${height}px`, backgroundColor: c.bg, borderLeft: `3px solid ${c.border}` }}>
                        <p className="font-ui text-[11px] font-normal leading-tight line-clamp-1" style={{ color: c.text }}>{s.workshopTitle}</p>
                        {height >= 44 && <p className="font-ui text-[10px] leading-tight mt-0.5" style={{ color: c.text, opacity: 0.75 }}>{fmtTime(start)} · {s.bookedCount}/{s.capacity}</p>}
                        {height >= 60 && (
                          <div className="mt-auto pt-1">
                            <div className="h-1 rounded-pill overflow-hidden bg-black/10">
                              <div className="h-full rounded-pill" style={{ width: `${fill * 100}%`, backgroundColor: c.border }} />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {dayWalkins.map(wi => {
                    const logged   = new Date(wi.createdAt);
                    const clampedH = Math.min(Math.max(logged.getHours(), HOUR_START), HOUR_END - 1);
                    const pinned   = new Date(logged);
                    pinned.setHours(clampedH, logged.getMinutes(), 0, 0);
                    const top = dateToTop(pinned);
                    if (top > GRID_H) return null;
                    return (
                      <div key={wi.id}
                        className="absolute left-1 right-1 rounded-tight flex flex-col px-2 py-1.5 z-10 overflow-hidden"
                        style={{ top: `${Math.max(0, top)}px`, height: "44px", backgroundColor: "rgba(201,142,20,0.2)", borderLeft: `4px solid ${T.warning}` }}>
                        <p className="font-ui text-[11px] font-normal leading-tight line-clamp-1" style={{ color: "#7A5600" }}>{wi.notes || "Walk-in"}</p>
                        <p className="font-ui text-[10px] leading-tight mt-0.5" style={{ color: "#7A5600", opacity: 0.75 }}>{Number(wi.amount).toFixed(3)} KWD</p>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
