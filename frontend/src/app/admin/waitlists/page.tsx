"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Spinner, EmptyState, Table, Td } from "@/components/admin/ui";

interface WaitlistEntry {
  id: number; workshopSessionId: number; workshopTitle: string;
  sessionStartTime: string; userId: number; customerName: string;
  customerEmail: string; joinedAt: string; notified: boolean; notifiedAt?: string;
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("") || "?";
}

function formatSession(dt: string) {
  const d = new Date(dt);
  const weekday = d.toLocaleDateString("en-GB", { weekday: "short" });
  const day     = d.toLocaleDateString("en-GB", { day: "numeric" });
  const month   = d.toLocaleDateString("en-GB", { month: "short" });
  const time    = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
  return `${weekday} ${day} ${month} · ${time}`;
}

function formatDate(dt: string) {
  return new Date(dt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function CustomerAvatar({ name }: { name: string }) {
  return (
    <div className="w-8 h-8 rounded-full bg-sunken flex items-center justify-center shrink-0">
      <span className="font-ui text-xs font-normal text-brand select-none">{initials(name)}</span>
    </div>
  );
}

function WaitlistRow({ entry, position, onNotify, onRemove, notifying, removing }: {
  entry: WaitlistEntry; position: number; onNotify: () => void; onRemove: () => void;
  notifying: boolean; removing: boolean;
}) {
  return (
    <tr>
      <Td>
        <div className="flex items-center gap-2.5">
          <CustomerAvatar name={entry.customerName} />
          <div className="min-w-0">
            <p className="font-ui font-normal text-gray-900 text-sm truncate">{entry.customerName}</p>
            <p className="font-ui text-xs text-gray-400 mt-0.5 truncate">{entry.customerEmail}</p>
          </div>
        </div>
      </Td>
      <Td><span className="font-ui text-sm text-gray-700">{entry.workshopTitle}</span></Td>
      <Td><span className="font-ui text-sm text-gray-700 whitespace-nowrap">{formatSession(entry.sessionStartTime)}</span></Td>
      <Td><span className="font-ui text-sm text-gray-500">{formatDate(entry.joinedAt)}</span></Td>
      <Td><span className="font-ui text-sm text-gray-700 font-normal">{ordinal(position)}</span></Td>
      <Td>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onNotify} disabled={notifying || entry.notified}
            title={entry.notified ? `Notified ${entry.notifiedAt ? formatDate(entry.notifiedAt) : ""}` : "Send notification"}
            className={`font-ui px-2.5 py-1 rounded-tight text-xs font-normal transition disabled:opacity-50 disabled:cursor-not-allowed ${
              entry.notified ? "bg-info/10 text-info" : "bg-sunken text-gray-700 hover:bg-sunken/70"
            }`}>
            {notifying ? "…" : entry.notified ? "Notified" : "Notify"}
          </button>
          <button type="button" onClick={onRemove} disabled={removing}
            className="font-ui w-7 h-7 rounded-tight flex items-center justify-center transition hover:bg-danger/10 text-gray-300 hover:text-danger disabled:opacity-50">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M1 1l12 12M13 1L1 13"/>
            </svg>
          </button>
        </div>
      </Td>
    </tr>
  );
}

export default function WaitlistsPage() {
  const [entries, setEntries]           = useState<WaitlistEntry[]>([]);
  const [loading, setLoading]           = useState(true);
  const [notifyingId, setNotifyingId]   = useState<number | null>(null);
  const [removingId, setRemovingId]     = useState<number | null>(null);
  const [notifyingAll, setNotifyingAll] = useState(false);

  function load() {
    setLoading(true);
    api.get<WaitlistEntry[]>("/api/waitlist/admin/all")
      .then(setEntries)
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  async function notifyEntry(id: number) {
    setNotifyingId(id);
    try { await api.post(`/api/waitlist/${id}/notify`); load(); }
    catch { alert("Failed to send notification."); }
    finally { setNotifyingId(null); }
  }

  async function removeEntry(id: number) {
    setRemovingId(id);
    try { await api.del(`/api/waitlist/admin/${id}`); load(); }
    catch { alert("Failed to remove entry."); }
    finally { setRemovingId(null); }
  }

  async function notifyAll() {
    setNotifyingAll(true);
    try { await api.post("/api/waitlist/admin/notify-all"); load(); }
    catch { alert("Failed to notify all."); }
    finally { setNotifyingAll(false); }
  }

  const positionMap = new Map<number, number>();
  const sessionCounters = new Map<number, number>();
  entries.forEach(e => {
    const count = (sessionCounters.get(e.workshopSessionId) ?? 0) + 1;
    sessionCounters.set(e.workshopSessionId, count);
    positionMap.set(e.id, count);
  });

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-normal text-gray-900">Waitlists</h1>
          <p className="font-ui text-sm text-gray-400 mt-0.5">Customers waiting for fully booked sessions.</p>
        </div>
        <button type="button" onClick={notifyAll} disabled={entries.length === 0 || notifyingAll}
          className="font-ui mt-1 px-4 py-2 text-sm font-normal bg-ink text-white rounded-pill transition hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shrink-0">
          {notifyingAll ? "Notifying…" : "Notify all"}
        </button>
      </div>

      {entries.length > 0 && (
        <div className="flex items-center gap-4 mb-5">
          {[
            { label: "Total waiting", value: entries.length },
            { label: "Notified",      value: entries.filter(e => e.notified).length },
            { label: "Pending",       value: entries.filter(e => !e.notified).length },
          ].map(s => (
            <div key={s.label} className="bg-sunken rounded-tight px-4 py-2 flex items-center gap-2">
              <span className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-brand">{s.label}</span>
              <span className="font-display font-normal text-gray-900">{s.value}</span>
            </div>
          ))}
        </div>
      )}

      {entries.length === 0 ? (
        <EmptyState message="No waitlists — all sessions have available spots." />
      ) : (
        <Table headers={["Customer", "Workshop", "Session", "Joined", "Position", "Actions"]}>
          {entries.map(entry => (
            <WaitlistRow key={entry.id} entry={entry} position={positionMap.get(entry.id) ?? 1}
              onNotify={() => notifyEntry(entry.id)} onRemove={() => removeEntry(entry.id)}
              notifying={notifyingId === entry.id} removing={removingId === entry.id} />
          ))}
        </Table>
      )}
    </div>
  );
}
