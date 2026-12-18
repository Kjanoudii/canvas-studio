"use client";
import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { PageHeader, Button, Spinner, EmptyState, ErrorMsg, Table, Td } from "@/components/admin/ui";

interface BlockedDate {
  id: number; date: string; reason?: string; createdAt?: string;
}

function fmt(dateStr: string) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-GB", {
    weekday: "short", year: "numeric", month: "short", day: "numeric",
  });
}

function fmtAdded(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });
}

function isPast(dateStr: string) {
  return new Date(dateStr + "T00:00:00") < new Date(new Date().toDateString());
}

export default function BlockedDatesPage() {
  const [dates, setDates]         = useState<BlockedDate[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");
  const [dateInput, setDateInput] = useState("");
  const [reason, setReason]       = useState("");
  const [saving, setSaving]       = useState(false);
  const [formError, setFormError] = useState("");
  const [showPast, setShowPast]   = useState(false);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const confirmRef = useRef<HTMLDivElement>(null);

  function load() {
    setLoading(true);
    api.get<BlockedDate[]>("/api/blocked-dates")
      .then(setDates)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (confirmId === null) return;
    function handle(e: MouseEvent) {
      if (confirmRef.current && !confirmRef.current.contains(e.target as Node)) setConfirmId(null);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [confirmId]);

  async function block(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setFormError("");
    try {
      await api.post("/api/blocked-dates", { date: dateInput, reason: reason || null });
      setDateInput(""); setReason(""); load();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Failed to block date.");
    } finally { setSaving(false); }
  }

  async function unblock(id: number) {
    setConfirmId(null);
    await api.del(`/api/blocked-dates/${id}`);
    load();
  }

  const upcoming = dates.filter(d => !isPast(d.date));
  const past     = dates.filter(d => isPast(d.date));
  const visible  = showPast ? dates : upcoming;

  return (
    <div>
      <PageHeader title="Blocked Dates" />

      <div className="bg-white rounded-card border border-black/5 p-5 mb-6">
        <h2 className="font-display text-sm font-normal text-ink mb-1">Block a date</h2>
        <p className="font-ui text-xs text-olive-ui mb-4">Customers will not be able to book any sessions on a blocked date.</p>
        <form onSubmit={block} className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block font-ui text-xs text-gray-500 mb-1">Date</label>
            <input required type="date" value={dateInput} onChange={e => setDateInput(e.target.value)}
              className="border border-black/10 rounded-tight px-3 py-2 font-ui text-sm focus:outline-none focus:border-accent/60" />
          </div>
          <div className="flex-1 min-w-48">
            <label className="block font-ui text-xs text-gray-500 mb-1">Reason (optional)</label>
            <input type="text" value={reason} onChange={e => setReason(e.target.value)}
              placeholder="e.g. Public holiday, maintenance…"
              className="w-full border border-black/10 rounded-tight px-3 py-2 font-ui text-sm focus:outline-none focus:border-accent/60" />
          </div>
          <Button type="submit" disabled={saving}>{saving ? "Blocking…" : "Block Date"}</Button>
        </form>
        {formError && <p className="font-ui text-sm text-red-500 mt-2">{formError}</p>}
      </div>

      {error && <ErrorMsg message={error} />}

      {loading ? <Spinner /> : dates.length === 0 ? (
        <EmptyState message="No dates are currently blocked." />
      ) : (
        <>
          {past.length > 0 && (
            <div className="flex items-center justify-between mb-3">
              <p className="font-ui text-xs text-olive-ui">{upcoming.length} upcoming · {past.length} past</p>
              <button onClick={() => setShowPast(p => !p)} className="font-ui text-xs text-accent hover:underline">
                {showPast ? "Hide past dates" : `Show past dates (${past.length})`}
              </button>
            </div>
          )}

          <Table headers={["Date", "Reason", "Added", ""]}>
            {visible.map(d => (
              <tr key={d.id} className={isPast(d.date) ? "opacity-50" : undefined}>
                <Td>
                  <span className="font-ui font-normal text-ink">{fmt(d.date)}</span>
                  {isPast(d.date) && (
                    <span className="ml-2 font-ui text-[11px] text-olive-ui bg-sunken px-1.5 py-0.5 rounded-pill">past</span>
                  )}
                </Td>
                <Td>{d.reason ?? <span className="font-ui text-gray-400 italic text-sm">No reason given</span>}</Td>
                <Td><span className="font-ui text-sm text-olive-ui">{fmtAdded(d.createdAt)}</span></Td>
                <Td>
                  {confirmId === d.id ? (
                    <div ref={confirmRef} className="flex items-center gap-2">
                      <span className="font-ui text-xs text-ink">Unblock this date?</span>
                      <Button size="sm" variant="danger" onClick={() => unblock(d.id)}>Yes, unblock</Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirmId(null)}>Cancel</Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setConfirmId(d.id)}>Unblock</Button>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        </>
      )}
    </div>
  );
}
