"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

interface Session {
  id: number;
  workshopId: number;
  workshopTitle: string;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
  availableSpots: number;
  isFullyBooked: boolean;
  status: string;
}

type StatusFilter = "all" | "Scheduled" | "Completed" | "Cancelled";

const STATUS_LABELS: Record<string, string> = {
  Scheduled: "Scheduled",
  Completed: "Completed",
  Cancelled: "Cancelled",
};

function statusChip(status: string) {
  if (status === "Scheduled") return "bg-info/10 text-info";
  if (status === "Completed")  return "bg-brand/10 text-brand";
  if (status === "Cancelled")  return "bg-danger/10 text-danger";
  return "bg-sunken text-olive-ui";
}

function fillCls(booked: number, cap: number) {
  const pct = booked / cap;
  if (pct >= 1)   return "bg-danger";
  if (pct >= 0.8) return "bg-warning";
  return "bg-brand";
}

export default function AllSessionsPage() {
  const [sessions, setSessions]   = useState<Session[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");
  const [search, setSearch]       = useState("");
  const [status, setStatus]       = useState<StatusFilter>("all");
  const [workshopFilter, setWorkshopFilter] = useState("");
  const [workshopOpen, setWorkshopOpen]     = useState(false);
  const workshopRef                          = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get<Session[]>("/api/sessions/admin/all")
      .then(setSessions)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (workshopRef.current && !workshopRef.current.contains(e.target as Node)) {
        setWorkshopOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const workshops = Array.from(new Set(sessions.map(s => s.workshopTitle).filter(Boolean)));

  const visible = sessions.filter(s => {
    if (status !== "all" && s.status !== status) return false;
    if (workshopFilter && s.workshopTitle !== workshopFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return s.workshopTitle.toLowerCase().includes(q);
    }
    return true;
  });

  const counts = {
    all:       sessions.length,
    Scheduled: sessions.filter(s => s.status === "Scheduled").length,
    Completed: sessions.filter(s => s.status === "Completed").length,
    Cancelled: sessions.filter(s => s.status === "Cancelled").length,
  };

  return (
    <div className="min-h-full">
      <div className="mb-6">
        <nav className="flex items-center gap-1 font-ui text-xs text-olive-ui mb-1.5">
          <span>Bookings</span>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M4.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="text-ink font-normal">Sessions</span>
        </nav>
        <h1 className="font-display text-2xl font-normal text-ink">All Sessions</h1>
        <p className="font-ui text-sm text-olive-ui mt-0.5">Every scheduled, completed and cancelled session across all workshops.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="flex gap-0.5 p-1 bg-sunken rounded-tight">
          {(["all", "Scheduled", "Completed", "Cancelled"] as StatusFilter[]).map(f => (
            <button
              key={f}
              type="button"
              onClick={() => setStatus(f)}
              className={`font-ui px-3 py-1.5 text-xs font-normal rounded-mark transition capitalize ${
                status === f ? "bg-white text-ink shadow-sm" : "text-olive-ui hover:text-ink"
              }`}
            >
              {f === "all" ? "All" : STATUS_LABELS[f]}{" "}
              <span className="opacity-60">{counts[f]}</span>
            </button>
          ))}
        </div>

        <div className="relative min-w-[200px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-olive-ui" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" strokeWidth="2"/>
            <path d="m21 21-4.35-4.35" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <input
            type="search"
            placeholder="Search by workshop…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="font-ui w-full bg-sunken rounded-tight pl-8 pr-3 py-1.5 text-sm text-ink placeholder-olive-ui border-0 focus:outline-none focus:ring-2 focus:ring-accent/40 transition"
          />
        </div>

        <div ref={workshopRef} className="relative">
          <button
            type="button"
            onClick={() => setWorkshopOpen(o => !o)}
            className={`flex items-center gap-1.5 font-ui text-xs font-normal px-3 py-1.5 rounded-tight transition ${
              workshopFilter
                ? "bg-accent/10 text-accent"
                : "bg-sunken text-olive-ui hover:text-ink"
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="1" width="12" height="12" rx="2"/>
              <path d="M4 7h6M4 4.5h6M4 9.5h3.5"/>
            </svg>
            {workshopFilter || "All Workshops"}
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
              className={`transition-transform ${workshopOpen ? "rotate-180" : ""}`}>
              <path d="M2 3.5l3 3 3-3"/>
            </svg>
          </button>

          {workshopOpen && (
            <div className="absolute top-full left-0 mt-1.5 z-20 bg-white border border-black/[0.07] rounded-card shadow-lg py-1 min-w-[180px]">
              {["", ...workshops].map(w => (
                <button
                  key={w || "__all"}
                  type="button"
                  onClick={() => { setWorkshopFilter(w); setWorkshopOpen(false); }}
                  className={`w-full text-left font-ui text-xs px-3 py-2 transition-colors ${
                    workshopFilter === w
                      ? "text-accent font-normal bg-accent/5"
                      : "text-ink hover:bg-sunken"
                  }`}
                >
                  {w || "All Workshops"}
                </button>
              ))}
            </div>
          )}
        </div>

        {(workshopFilter || search) && (
          <button
            type="button"
            onClick={() => { setWorkshopFilter(""); setSearch(""); }}
            className="font-ui text-xs text-olive-ui hover:text-ink transition px-1"
          >
            Clear
          </button>
        )}

        <span className="ml-auto font-ui text-xs text-olive-ui">{visible.length} session{visible.length !== 1 ? "s" : ""}</span>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        </div>
      ) : error ? (
        <div className="bg-danger/10 text-danger rounded-tight px-4 py-3 font-ui text-sm">{error}</div>
      ) : visible.length === 0 ? (
        <div className="text-center py-20 font-ui text-sm text-olive-ui">No sessions found.</div>
      ) : (
        <div className="bg-white rounded-card border border-black/5 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-black/5">
                <th className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-olive-ui text-left px-5 py-3">Workshop</th>
                <th className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-olive-ui text-left px-5 py-3">Date &amp; time</th>
                <th className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-olive-ui text-left px-5 py-3">Seats</th>
                <th className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-olive-ui text-left px-5 py-3">Fill</th>
                <th className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-olive-ui text-left px-5 py-3">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {visible.map(s => {
                const start   = new Date(s.startTime);
                const end     = new Date(s.endTime);
                const fillPct = Math.min(s.bookedCount / Math.max(s.capacity, 1), 1) * 100;
                return (
                  <tr key={s.id} className="hover:bg-sunken/40 transition-colors">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/admin/workshops/${s.workshopId}/edit`}
                        className="font-ui text-sm font-normal text-ink hover:text-accent transition-colors"
                      >
                        {s.workshopTitle}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-ui text-sm text-ink">
                        {start.toLocaleDateString("en-GB", { dateStyle: "medium" })}
                      </p>
                      <p className="font-ui text-xs text-olive-ui">
                        {start.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                        {" – "}
                        {end.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-ui text-sm text-ink">
                      {s.bookedCount} / {s.capacity}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 min-w-[80px]">
                        <div className="flex-1 h-1.5 bg-sunken rounded-pill overflow-hidden">
                          <div
                            className={`h-full rounded-pill ${fillCls(s.bookedCount, s.capacity)}`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                        <span className="font-ui text-xs text-olive-ui w-7 text-right shrink-0">
                          {Math.round(fillPct)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`font-ui text-[11px] font-normal px-2 py-0.5 rounded-pill ${statusChip(s.status)}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/admin/workshops/${s.workshopId}/sessions`}
                        className="font-ui text-xs font-normal text-olive-ui hover:text-accent transition-colors"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
