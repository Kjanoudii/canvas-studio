"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import {
  Badge, Button, Field, Spinner, ErrorMsg, ConfirmDialog,
  inputCls, selectCls,
} from "@/components/admin/ui";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Workshop {
  id: number;
  title: string;
  isActive: boolean;
}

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
  cancellationReason?: string;
}

interface Booking {
  id: number;
  userId: number;
  customerName: string;
  customerEmail: string;
  workshopSessionId: number;
  participantCount: number;
  totalAmount: number;
  status: string;
  paymentReference?: string;
  createdAt: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function initials(name: string) {
  return name.split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase() || "?";
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function fillPct(booked: number, capacity: number) {
  if (capacity === 0) return 0;
  return Math.min(100, Math.round((booked / capacity) * 100));
}

function fillColor(pct: number, isFull: boolean) {
  if (isFull) return "bg-danger";
  if (pct >= 70) return "bg-warning";
  return "bg-accent";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-card border border-black/5 ${className}`}>
      {children}
    </div>
  );
}

function AttendanceChip({ status }: { status: string }) {
  const map: Record<string, { bg: string; text: string; label: string }> = {
    Confirmed:  { bg: "rgba(63,103,100,0.1)",  text: "#3F6764", label: "Attending" },
    Cancelled:  { bg: "rgba(179,38,30,0.1)",   text: "#B3261E", label: "Cancelled" },
    NoShow:     { bg: "rgba(94,92,62,0.08)",   text: "#5E5C3E", label: "Absent" },
    Pending:    { bg: "rgba(201,142,20,0.1)",  text: "#C98E14", label: "Not checked in" },
  };
  const c = map[status] ?? { bg: "rgba(94,92,62,0.08)", text: "#5E5C3E", label: status };
  return (
    <span
      className="font-ui inline-flex items-center px-2 py-0.5 rounded-pill text-[11px] font-normal"
      style={{ backgroundColor: c.bg, color: c.text }}
    >
      {c.label}
    </span>
  );
}

// ─── Add session modal ────────────────────────────────────────────────────────

interface AddSessionModalProps {
  workshopId: number;
  onClose: () => void;
  onCreated: () => void;
}

function useConflictCheck(date: string, startTime: string, endTime: string, excludeId?: number) {
  const [conflict, setConflict] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!date || !startTime || !endTime) { setConflict(null); return; }
    const newStart = new Date(`${date}T${startTime}:00`);
    const newEnd   = new Date(`${date}T${endTime}:00`);
    if (newEnd <= newStart) { setConflict(null); return; }

    let cancelled = false;
    setChecking(true);

    const dayStart = `${date}T00:00:00`;
    const dayEnd   = `${date}T23:59:59`;

    Promise.all([
      api.get<Session[]>(`/api/sessions/upcoming?from=${dayStart}&to=${dayEnd}`),
      api.get<{ id: number; preferredDate: string; eventType: string; contactName: string; status: string }[]>("/api/private-events"),
    ]).then(([sessions, events]) => {
      if (cancelled) return;

      const sessionHit = sessions.find(s =>
        s.id !== excludeId &&
        s.status !== "Cancelled" &&
        new Date(s.startTime) < newEnd &&
        new Date(s.endTime) > newStart
      );
      if (sessionHit) {
        setConflict(`Conflicts with "${sessionHit.workshopTitle}" (${fmtTime(sessionHit.startTime)}–${fmtTime(sessionHit.endTime)})`);
        setChecking(false); return;
      }

      const eventHit = events.find(e =>
        ["Approved", "Paid", "Completed"].includes(e.status) &&
        new Date(e.preferredDate).toDateString() === newStart.toDateString()
      );
      if (eventHit) {
        setConflict(`Private event already booked on this day: "${eventHit.eventType}" for ${eventHit.contactName}`);
        setChecking(false); return;
      }

      setConflict(null);
      setChecking(false);
    }).catch(() => { if (!cancelled) { setConflict(null); setChecking(false); } });

    return () => { cancelled = true; };
  }, [date, startTime, endTime, excludeId]);

  return { conflict, checking };
}

function AddSessionModal({ workshopId, onClose, onCreated }: AddSessionModalProps) {
  const [date, setDate]           = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime]     = useState("");
  const [capacity, setCapacity]   = useState("12");
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState("");

  const { conflict, checking } = useConflictCheck(date, startTime, endTime);

  async function handleAdd() {
    if (!date || !startTime || !endTime) { setError("Please fill in all required fields."); return; }
    setSaving(true); setError("");
    try {
      await api.post("/api/sessions", {
        workshopId,
        startTime: `${date}T${startTime}:00`,
        endTime: `${date}T${endTime}:00`,
        capacity: Number(capacity),
      });
      onCreated();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to create session");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-card shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-normal text-gray-900 text-base">Add Session</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition w-7 h-7 flex items-center justify-center rounded-full hover:bg-black/5"
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 14 14">
              <path d="M1 1l12 12M13 1L1 13" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <Field label="Date">
            <input type="date" className={inputCls} value={date} onChange={e => setDate(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start time">
              <input type="time" className={inputCls} value={startTime} onChange={e => setStartTime(e.target.value)} />
            </Field>
            <Field label="End time">
              <input type="time" className={inputCls} value={endTime} onChange={e => setEndTime(e.target.value)} />
            </Field>
          </div>
          <Field label="Capacity">
            <input type="number" min="1" className={inputCls} value={capacity} onChange={e => setCapacity(e.target.value)} />
          </Field>
        </div>

        {checking && (
          <div className="mt-3 flex items-center gap-2 text-olive-ui font-ui text-xs">
            <svg className="animate-spin" width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="14 14" /></svg>
            Checking for conflicts…
          </div>
        )}
        {conflict && (
          <div className="mt-3 bg-warning/10 border border-warning/30 rounded-inner px-3 py-2.5 flex items-start gap-2">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#C98E14" strokeWidth="1.8" strokeLinecap="round" className="mt-0.5 shrink-0"><path d="M8 3L14 13H2L8 3z" /><path d="M8 7v3M8 11.5v.5" /></svg>
            <p className="font-ui text-xs text-warning leading-snug">{conflict}</p>
          </div>
        )}
        {error && <div className="mt-3"><ErrorMsg message={error} /></div>}

        <div className="flex justify-end gap-3 mt-5">
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" disabled={saving || !!conflict || checking} onClick={handleAdd}>{saving ? "Adding…" : "Add session"}</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Edit session modal ───────────────────────────────────────────────────────

interface EditSessionModalProps {
  session: Session;
  onClose: () => void;
  onUpdated: () => void;
}

function EditSessionModal({ session, onClose, onUpdated }: EditSessionModalProps) {
  const startD = new Date(session.startTime);
  const endD   = new Date(session.endTime);
  const pad    = (n: number) => String(n).padStart(2, "0");

  const [date, setDate]           = useState(startD.toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState(`${pad(startD.getHours())}:${pad(startD.getMinutes())}`);
  const [endTime, setEndTime]     = useState(`${pad(endD.getHours())}:${pad(endD.getMinutes())}`);
  const [capacity, setCapacity]   = useState(String(session.capacity));
  const [status, setStatus]       = useState(session.status);
  const [cancelReason, setCancelReason] = useState(session.cancellationReason ?? "");
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState("");

  // Only check conflicts when session is staying Scheduled
  const checkDate  = status === "Scheduled" ? date : "";
  const checkStart = status === "Scheduled" ? startTime : "";
  const checkEnd   = status === "Scheduled" ? endTime : "";
  const { conflict, checking } = useConflictCheck(checkDate, checkStart, checkEnd, session.id);

  async function handleSave() {
    setSaving(true); setError("");
    try {
      await api.put(`/api/sessions/${session.id}`, {
        startTime: `${date}T${startTime}:00`,
        endTime: `${date}T${endTime}:00`,
        capacity: Number(capacity),
        status,
        cancellationReason: cancelReason || null,
      });
      onUpdated();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-card shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-normal text-gray-900 text-base">Edit Session</h2>
          <button type="button" onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition w-7 h-7 flex items-center justify-center rounded-full hover:bg-black/5">
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 14 14">
              <path d="M1 1l12 12M13 1L1 13" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <Field label="Date">
            <input type="date" className={inputCls} value={date} onChange={e => setDate(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start time">
              <input type="time" className={inputCls} value={startTime} onChange={e => setStartTime(e.target.value)} />
            </Field>
            <Field label="End time">
              <input type="time" className={inputCls} value={endTime} onChange={e => setEndTime(e.target.value)} />
            </Field>
          </div>
          <Field label="Capacity">
            <input type="number" min="1" className={inputCls} value={capacity} onChange={e => setCapacity(e.target.value)} />
          </Field>
          <Field label="Status">
            <select className={selectCls} value={status} onChange={e => setStatus(e.target.value)}>
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </Field>
          {status === "Cancelled" && (
            <Field label="Cancellation reason">
              <input type="text" className={inputCls} value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Reason (optional)" />
            </Field>
          )}
        </div>

        {checking && (
          <div className="mt-3 flex items-center gap-2 text-olive-ui font-ui text-xs">
            <svg className="animate-spin" width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="14 14" /></svg>
            Checking for conflicts…
          </div>
        )}
        {conflict && (
          <div className="mt-3 bg-warning/10 border border-warning/30 rounded-inner px-3 py-2.5 flex items-start gap-2">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#C98E14" strokeWidth="1.8" strokeLinecap="round" className="mt-0.5 shrink-0"><path d="M8 3L14 13H2L8 3z" /><path d="M8 7v3M8 11.5v.5" /></svg>
            <p className="font-ui text-xs text-warning leading-snug">{conflict}</p>
          </div>
        )}
        {error && <div className="mt-3"><ErrorMsg message={error} /></div>}

        <div className="flex justify-end gap-3 mt-5">
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" disabled={saving || (status === "Scheduled" && (!!conflict || checking))} onClick={handleSave}>{saving ? "Saving…" : "Save changes"}</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Session row ──────────────────────────────────────────────────────────────

function SessionRow({
  session,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
}: {
  session: Session;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pct      = fillPct(session.bookedCount, session.capacity);
  const barColor = fillColor(pct, session.isFullyBooked);

  return (
    <div
      onClick={onSelect}
      className={`relative p-4 mb-3 rounded-card border cursor-pointer transition-all ${
        isSelected
          ? "border-accent/40 bg-accent/5 shadow-sm"
          : "border-black/5 bg-white hover:border-black/10 hover:shadow-sm"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-display font-normal text-gray-900 text-sm">
            {fmtDate(session.startTime)}
          </p>
          <p className="font-ui text-xs text-gray-500 mt-0.5">
            {fmtTime(session.startTime)} – {fmtTime(session.endTime)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge status={session.status} />
          {/* More menu */}
          <div className="relative">
            <button
              type="button"
              onClick={e => { e.stopPropagation(); setMenuOpen(o => !o); }}
              className="font-ui w-7 h-7 flex items-center justify-center rounded-tight text-gray-400 hover:text-gray-700 hover:bg-sunken transition"
            >
              ⋯
            </button>
            {menuOpen && (
              <div
                className="absolute right-0 top-full mt-1 w-36 bg-white border border-black/5 rounded-inner shadow-lg py-1 z-30"
                onClick={e => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => { onEdit(); setMenuOpen(false); }}
                  className="font-ui w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-sunken/60 transition"
                >
                  Edit session
                </button>
                <button
                  type="button"
                  onClick={() => { onDelete(); setMenuOpen(false); }}
                  className="font-ui w-full text-left px-4 py-2 text-xs text-danger hover:bg-danger/5 transition"
                >
                  Delete session
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fill bar */}
      <div className="mt-3">
        <div className="flex items-center justify-between mb-1">
          <span className="font-ui text-xs text-gray-500">
            {session.bookedCount} / {session.capacity} seats
          </span>
          {session.isFullyBooked && (
            <span className="font-ui text-[10px] font-normal text-danger uppercase tracking-[0.06em]">Full</span>
          )}
        </div>
        <div className="h-1 w-full bg-sunken rounded-pill overflow-hidden">
          <div
            className={`h-full rounded-pill transition-all ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Participant row ──────────────────────────────────────────────────────────

function ParticipantRow({
  booking,
}: {
  booking: Booking;
}) {
  return (
    <div className="flex items-center gap-3 py-3 border-b border-black/5 last:border-0">
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full bg-sunken flex items-center justify-center shrink-0">
        <span className="font-ui text-[11px] font-normal text-brand">
          {initials(booking.customerName)}
        </span>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-ui text-sm font-normal text-gray-900 truncate">{booking.customerName}</p>
        <p className="font-ui text-xs text-olive-ui truncate">#{String(booking.id).padStart(5, "0")}</p>
      </div>

      {/* Attendance chip */}
      <AttendanceChip status={booking.status} />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type FilterTab = "all" | "upcoming" | "completed" | "cancelled";

function isUpcoming(s: Session) {
  return s.status === "Scheduled" && new Date(s.startTime) >= new Date();
}

export default function WorkshopSessionsPage() {
  const params = useParams<{ id: string }>();

  const [workshop, setWorkshop]               = useState<Workshop | null>(null);
  const [sessions, setSessions]               = useState<Session[]>([]);
  const [filterTab, setFilterTab]             = useState<FilterTab>("all");
  const [loading, setLoading]                 = useState(true);
  const [loadError, setLoadError]             = useState("");
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [bookings, setBookings]               = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [showAddModal, setShowAddModal]       = useState(false);
  const [editSession, setEditSession]         = useState<Session | null>(null);
  const [confirmDelete, setConfirmDelete]     = useState<Session | null>(null);
  const [actionError, setActionError]         = useState("");

  // ── Load workshop info ────────────────────────────────────────────────────
  useEffect(() => {
    api.get<Workshop & { title: string }>(`/api/workshops/${params.id}`)
      .then(w => setWorkshop({ id: w.id, title: w.title, isActive: w.isActive }))
      .catch(() => { /* non-fatal */ });
  }, [params.id]);

  // ── Load sessions ─────────────────────────────────────────────────────────
  const loadSessions = useCallback(() => {
    setLoading(true);
    api.get<Session[]>(`/api/sessions/admin/workshop/${params.id}`)
      .then(setSessions)
      .catch(e => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, [params.id]);

  useEffect(() => { loadSessions(); }, [loadSessions]);

  // ── Load bookings for selected session ───────────────────────────────────
  useEffect(() => {
    if (!selectedSession) { setBookings([]); return; }
    setBookingsLoading(true);
    api.get<Booking[]>(`/api/bookings?sessionId=${selectedSession.id}`)
      .then(setBookings)
      .catch(() => setBookings([]))
      .finally(() => setBookingsLoading(false));
  }, [selectedSession]);

  // ── Download CSV ──────────────────────────────────────────────────────────
  async function downloadCsv() {
    if (!selectedSession) return;
    try {
      const blob = await api.getBlob(`/api/sessions/${selectedSession.id}/participants/csv`);
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url;
      a.download = `session-${selectedSession.id}-participants.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { alert("Failed to download CSV."); }
  }

  // ── Delete session ────────────────────────────────────────────────────────
  async function handleDelete(session: Session) {
    setActionError("");
    try {
      await api.del(`/api/sessions/${session.id}`);
      if (selectedSession?.id === session.id) setSelectedSession(null);
      loadSessions();
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Delete failed");
    }
    setConfirmDelete(null);
  }

  // ── Filter ───────────────────────────────────────────────────────────────
  const filteredSessions = sessions.filter(s => {
    if (filterTab === "upcoming")  return isUpcoming(s);
    if (filterTab === "completed") return s.status === "Completed";
    if (filterTab === "cancelled") return s.status === "Cancelled";
    return true;
  });

  const counts = {
    all:       sessions.length,
    upcoming:  sessions.filter(isUpcoming).length,
    completed: sessions.filter(s => s.status === "Completed").length,
    cancelled: sessions.filter(s => s.status === "Cancelled").length,
  };

  // ── Render ────────────────────────────────────────────────────────────────
  const workshopName = workshop?.title ?? `Workshop #${params.id}`;

  return (
    <div className="min-h-full bg-page">
      {/* ── Topbar ── */}
      <div className="sticky top-0 z-20 bg-white border-b border-black/5 px-6 py-3 flex items-center gap-3">
        <Link
          href={`/admin/workshops/${params.id}/edit`}
          className="font-ui flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition shrink-0"
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 16 16"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 3L5 8l5 5" />
          </svg>
          <span className="max-w-[200px] truncate">{workshopName}</span>
        </Link>
        <span className="text-gray-200">/</span>
        <span className="font-ui text-sm font-normal text-gray-900">Sessions</span>

        <div className="flex-1" />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="font-ui inline-flex items-center gap-1.5 px-4 py-2 text-xs font-normal bg-ink text-white rounded-pill hover:opacity-90 transition"
          >
            + Add session
          </button>
        </div>
      </div>

      {actionError && (
        <div className="max-w-6xl mx-auto px-6 pt-4">
          <ErrorMsg message={actionError} />
        </div>
      )}

      {/* ── Split body ── */}
      <div className="max-w-6xl mx-auto px-6 py-7 flex gap-5 items-start min-h-[calc(100vh-57px)]">

        {/* ── Left panel: session list (~55%) ── */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-normal text-gray-900">
              {sessions.length} session{sessions.length !== 1 ? "s" : ""}
            </h2>
          </div>

          {/* Filter tabs */}
          {!loading && !loadError && sessions.length > 0 && (
            <div className="flex gap-0.5 p-1 bg-sunken rounded-pill w-fit mb-4">
              {([
                { key: "all",       label: "All" },
                { key: "upcoming",  label: "Upcoming" },
                { key: "completed", label: "Completed" },
                { key: "cancelled", label: "Cancelled" },
              ] as { key: FilterTab; label: string }[]).map(t => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setFilterTab(t.key)}
                  className={`font-ui text-xs font-normal px-3.5 py-1.5 rounded-pill transition whitespace-nowrap ${
                    filterTab === t.key
                      ? "bg-white text-ink shadow-sm"
                      : "text-olive-ui hover:text-ink"
                  }`}
                >
                  {t.label}
                  {counts[t.key] > 0 && (
                    <span className={`ml-1.5 text-[10px] font-normal ${filterTab === t.key ? "text-olive-ui" : "text-olive-ui/60"}`}>
                      {counts[t.key]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-7 h-7 border-2 rounded-full animate-spin border-accent border-t-transparent" />
            </div>
          ) : loadError ? (
            <ErrorMsg message={loadError} />
          ) : sessions.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-12 h-12 rounded-full bg-sunken flex items-center justify-center mx-auto mb-3">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#9B9973" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="14" height="13" rx="2" />
                  <path d="M3 8h14M7 2v3M13 2v3" />
                </svg>
              </div>
              <p className="font-ui text-sm text-gray-400 mb-3">No sessions yet</p>
              <Button size="sm" onClick={() => setShowAddModal(true)}>Add first session</Button>
            </div>
          ) : filteredSessions.length === 0 ? (
            <p className="font-ui text-sm text-gray-400 py-10 text-center">No {filterTab} sessions.</p>
          ) : (
            filteredSessions.map(s => (
              <SessionRow
                key={s.id}
                session={s}
                isSelected={selectedSession?.id === s.id}
                onSelect={() => setSelectedSession(s)}
                onEdit={() => setEditSession(s)}
                onDelete={() => setConfirmDelete(s)}
              />
            ))
          )}
        </div>

        {/* ── Right panel: roster (~45%) ── */}
        <div className="w-[420px] shrink-0 sticky top-[57px]">
          {!selectedSession ? (
            <Card className="p-8 text-center">
              <div className="w-12 h-12 rounded-full bg-sunken flex items-center justify-center mx-auto mb-3">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#9B9973" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="8" cy="6" r="3" />
                  <circle cx="14" cy="8" r="2.5" />
                  <path d="M1 17c0-3.314 3.134-6 7-6s7 2.686 7 6" />
                  <path d="M14 14c1.657 0 3 1.343 3 3" />
                </svg>
              </div>
              <p className="font-ui text-sm text-gray-400">Select a session to view its roster</p>
            </Card>
          ) : (
            <Card>
              {/* Roster header */}
              <div className="px-5 pt-5 pb-4 border-b border-black/5">
                <p className="font-display font-normal text-gray-900 text-sm">
                  {fmtDate(selectedSession.startTime)}
                </p>
                <p className="font-ui text-xs text-gray-500 mt-0.5">
                  {fmtTime(selectedSession.startTime)} – {fmtTime(selectedSession.endTime)}
                </p>
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <Button size="sm" variant="secondary" onClick={downloadCsv}>
                    <span className="flex items-center gap-1">
                      <svg width="11" height="11" fill="none" stroke="currentColor" viewBox="0 0 16 16"
                        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M8 2v8M4 7l4 4 4-4" />
                        <path d="M2 13h12" />
                      </svg>
                      Download list
                    </span>
                  </Button>
                </div>
              </div>

              {/* Participant list */}
              <div className="px-5 pb-4">
                {bookingsLoading ? (
                  <div className="flex items-center justify-center py-10">
                    <div className="w-5 h-5 border-2 rounded-full animate-spin border-accent border-t-transparent" />
                  </div>
                ) : bookings.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="font-ui text-sm text-gray-400">No participants yet</p>
                  </div>
                ) : (
                  <div className="mt-1">
                    <div className="flex items-center justify-between py-2">
                      <p className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-brand">
                        {bookings.length} participant{bookings.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                    {bookings.map(b => (
                      <ParticipantRow
                        key={b.id}
                        booking={b}
                      />
                    ))}
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* ── Modals ── */}
      {showAddModal && (
        <AddSessionModal
          workshopId={Number(params.id)}
          onClose={() => setShowAddModal(false)}
          onCreated={() => { setShowAddModal(false); loadSessions(); }}
        />
      )}

      {editSession && (
        <EditSessionModal
          session={editSession}
          onClose={() => setEditSession(null)}
          onUpdated={() => {
            setEditSession(null);
            loadSessions();
            if (selectedSession?.id === editSession.id) setSelectedSession(null);
          }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          message={
            confirmDelete.bookedCount > 0
              ? `This session has ${confirmDelete.bookedCount} booking(s). You cannot delete it — cancel it instead.`
              : `Delete session on ${fmtDate(confirmDelete.startTime)}? This cannot be undone.`
          }
          onConfirm={() =>
            confirmDelete.bookedCount > 0
              ? setConfirmDelete(null)
              : handleDelete(confirmDelete)
          }
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
