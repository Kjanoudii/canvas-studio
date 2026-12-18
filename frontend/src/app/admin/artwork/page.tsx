"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import {
  PageHeader, Table, Td, Badge, Button, Spinner, EmptyState, ErrorMsg,
} from "@/components/admin/ui";

interface Artwork {
  id: number; bookingId: number; customerName: string; customerEmail: string;
  customerPhone?: string; workshopTitle: string; sessionStartTime: string;
  status: string; collectionDeadline?: string; notifiedAt?: string;
  collectedAt?: string; notes?: string;
}

const STATUSES = ["", "Pending", "Notified", "Collected", "Disposed"];

const MOCK_ITEMS: Artwork[] = [
  { id: 1, bookingId: 101, customerName: "Sara Al-Rashidi",  customerEmail: "sara@example.com",   customerPhone: "+965 9900 1122", workshopTitle: "Pottery Basics",      sessionStartTime: "2026-11-10T10:00:00Z", status: "Pending",   collectionDeadline: "2026-11-24T00:00:00Z" },
  { id: 2, bookingId: 102, customerName: "Noor Hamdan",       customerEmail: "noor@example.com",   customerPhone: "+965 9811 3344", workshopTitle: "Watercolour Florals", sessionStartTime: "2026-11-08T14:00:00Z", status: "Pending",   collectionDeadline: "2026-11-22T00:00:00Z" },
  { id: 3, bookingId: 103, customerName: "Lulwa Al-Sabah",    customerEmail: "lulwa@example.com",  customerPhone: "+965 9722 5566", workshopTitle: "Candle Making",       sessionStartTime: "2026-11-05T10:00:00Z", status: "Notified",  collectionDeadline: "2026-11-19T00:00:00Z", notifiedAt: "2026-11-12T09:00:00Z" },
  { id: 4, bookingId: 104, customerName: "Fatima Yusuf",      customerEmail: "fatima@example.com", customerPhone: "+965 9633 7788", workshopTitle: "Pottery Basics",      sessionStartTime: "2026-10-20T10:00:00Z", status: "Notified",  collectionDeadline: "2026-11-03T00:00:00Z", notifiedAt: "2026-10-27T10:00:00Z" },
  { id: 5, bookingId: 105, customerName: "Dana Al-Mutairi",   customerEmail: "dana@example.com",   customerPhone: "+965 9544 9900", workshopTitle: "Abstract Painting",   sessionStartTime: "2026-10-15T14:00:00Z", status: "Collected", collectionDeadline: "2026-10-29T00:00:00Z", collectedAt: "2026-10-25T11:30:00Z" },
  { id: 6, bookingId: 106, customerName: "Reem Khalid",       customerEmail: "reem@example.com",   customerPhone: "+965 9455 1122", workshopTitle: "Jewellery Making",    sessionStartTime: "2026-09-28T10:00:00Z", status: "Disposed",  collectionDeadline: "2026-10-12T00:00:00Z" },
];

function StatusFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onOut(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onOut);
    return () => document.removeEventListener("mousedown", onOut);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 font-ui text-sm text-ink bg-sunken rounded-tight px-3 py-2 border-2 border-transparent hover:border-black/8 transition-colors focus:outline-none focus:border-accent/60">
        <span>{value || "All statuses"}</span>
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          className={`transition-transform shrink-0 ${open ? "rotate-180" : ""}`}>
          <path d="M2 4.5l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-1 z-30 bg-white border border-black/[0.07] rounded-card shadow-lg py-1 min-w-[150px]">
          {STATUSES.map(s => (
            <button key={s || "__all"} type="button"
              onClick={() => { onChange(s); setOpen(false); }}
              className={`w-full text-left font-ui text-sm px-3 py-2 transition-colors ${
                value === s ? "text-accent bg-accent/5 font-normal" : "text-ink hover:bg-sunken"
              }`}>
              {s || "All statuses"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ArtworkPage() {
  const [items, setItems]           = useState<Artwork[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");
  const [statusFilter, setStatusFilter] = useState("Pending");

  function load() {
    setLoading(true);
    const filtered = statusFilter ? MOCK_ITEMS.filter(i => i.status === statusFilter) : MOCK_ITEMS;
    setItems(filtered);
    setLoading(false);
    // api.get<Artwork[]>(`/api/artwork-collection${statusFilter ? `?status=${statusFilter}` : ""}`)
    //   .then(setItems).catch(e => setError(e.message)).finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [statusFilter]);

  async function notify(id: number) {
    setItems(p => p.map(a => a.id === id ? { ...a, status: "Notified", notifiedAt: new Date().toISOString() } : a));
    // await api.patch(`/api/artwork-collection/${id}/notify`);
  }
  async function collect(id: number) {
    setItems(p => p.map(a => a.id === id ? { ...a, status: "Collected", collectedAt: new Date().toISOString() } : a));
    // await api.patch(`/api/artwork-collection/${id}/collect`);
  }
  async function dispose(id: number) {
    setItems(p => p.map(a => a.id === id ? { ...a, status: "Disposed" } : a));
    // await api.patch(`/api/artwork-collection/${id}/dispose`);
  }

  if (loading) return <Spinner />;
  if (error)   return <ErrorMsg message={error} />;

  return (
    <div>
      <PageHeader title="Artwork Collection" action={
        <StatusFilter value={statusFilter} onChange={setStatusFilter} />
      } />

      {items.length === 0 ? <EmptyState message="No artwork records." /> : (
        <Table headers={["Customer", "Workshop", "Session", "Status", "Deadline", "Actions"]}>
          {items.map(a => (
            <tr key={a.id}>
              <Td>
                <p className="font-normal">{a.customerName}</p>
                <p className="text-xs text-gray-400">{a.customerEmail}</p>
                {a.customerPhone && <p className="text-xs text-gray-400">{a.customerPhone}</p>}
              </Td>
              <Td>{a.workshopTitle}</Td>
              <Td>{new Date(a.sessionStartTime).toLocaleDateString("en-GB")}</Td>
              <Td><Badge status={a.status} /></Td>
              <Td>
                {a.collectionDeadline ? (
                  <span className={new Date(a.collectionDeadline) < new Date() ? "text-danger font-normal text-xs" : "text-xs"}>
                    {new Date(a.collectionDeadline).toLocaleDateString("en-GB")}
                  </span>
                ) : "—"}
              </Td>
              <Td>
                <div className="flex gap-1 flex-wrap">
                  {a.status === "Pending" && (
                    <Button size="sm" onClick={() => notify(a.id)}>Notify Customer</Button>
                  )}
                  {a.status === "Notified" && (
                    <Button size="sm" onClick={() => collect(a.id)}>Mark Collected</Button>
                  )}
                  {(a.status === "Pending" || a.status === "Notified") && (
                    <Button size="sm" variant="danger" onClick={() => dispose(a.id)}>Dispose</Button>
                  )}
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
