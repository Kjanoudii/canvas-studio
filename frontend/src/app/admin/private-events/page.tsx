"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import {
  Badge, Button, Modal, Field,
  inputCls, textareaCls, Spinner, ErrorMsg, ConfirmDialog,
} from "@/components/admin/ui";
import { PhoneInput } from "@/components/PhoneInput";

interface PrivateEvent {
  id: number; contactName: string; contactEmail: string; contactPhone: string;
  eventType: string; preferredDate: string; alternativeDate?: string;
  guestCount: number; activityPreference?: string; ageGroup?: string;
  additionalRequirements?: string; status: string;
  adminNotes?: string; totalAmount?: number; createdAt: string;
}

type ColumnKey = "new" | "awaiting" | "confirmed" | "completed";

const COLUMNS: { key: ColumnKey; label: string; statuses: string[] }[] = [
  { key: "new",       label: "New request",      statuses: ["Pending"] },
  { key: "awaiting",  label: "Awaiting payment",  statuses: ["Approved"] },
  { key: "confirmed", label: "Confirmed",          statuses: ["Paid"] },
  { key: "completed", label: "Completed",          statuses: ["Completed"] },
];

const CLOSED_STATUSES = ["Rejected", "Cancelled"];

const COLUMN_ACCENT: Record<ColumnKey, string> = {
  new:       "#C98E14",
  awaiting:  "#B45E3D",
  confirmed: "#3F6764",
  completed: "#5E5C3E",
};

const EMPTY_CREATE = {
  contactName: "", contactEmail: "", contactPhone: "",
  eventType: "", preferredDate: "", alternativeDate: "",
  guestCount: "1", activityPreference: "", ageGroup: "",
  additionalRequirements: "", status: "Pending", totalAmount: "", adminNotes: "",
};

function IconCalendar() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="12" height="12" rx="2" /><path d="M5 1v2M11 1v2M2 7h12" />
    </svg>
  );
}
function IconGuests() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="5" r="2.5" /><path d="M1 14c0-2.761 2.239-5 5-5s5 2.239 5 5" />
      <circle cx="12" cy="5" r="2" /><path d="M12 10c1.657 0 3 1.343 3 3" />
    </svg>
  );
}
function IconGift() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="6" width="14" height="2" rx="1" /><rect x="2" y="8" width="12" height="7" rx="1" />
      <path d="M8 6V15" /><path d="M5.5 6C4.119 6 3 4.881 3 3.5S4.119 1 5.5 1C7 1 8 3 8 6" />
      <path d="M10.5 6C11.881 6 13 4.881 13 3.5S11.881 1 10.5 1C9 1 8 3 8 6" />
    </svg>
  );
}
function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5l3 3" />
    </svg>
  );
}

function StatusDropdown({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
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
        className="w-full flex items-center justify-between gap-2 font-ui text-sm text-ink bg-sunken rounded-inner px-3.5 py-2.5 border-2 border-transparent focus:outline-none focus:border-accent/60 transition-colors">
        <span>{value}</span>
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          className={`transition-transform shrink-0 ${open ? "rotate-180" : ""}`}>
          <path d="M2 4.5l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-30 bg-white border border-black/[0.07] rounded-card shadow-lg py-1 min-w-full">
          {options.map(s => (
            <button key={s} type="button" onClick={() => { onChange(s); setOpen(false); }}
              className={`w-full text-left font-ui text-sm px-3 py-2 transition-colors ${
                value === s ? "text-accent bg-accent/5 font-normal" : "text-ink hover:bg-sunken"
              }`}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function EventCard({ ev, columnKey, onView, onApprove, onReject, onSendReminder }: {
  ev: PrivateEvent; columnKey: ColumnKey;
  onView: () => void; onApprove: () => void; onReject: () => void; onSendReminder: () => Promise<void>;
}) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleReminder() {
    setSending(true);
    try { await onSendReminder(); setSent(true); setTimeout(() => setSent(false), 3000); }
    finally { setSending(false); }
  }

  const date = new Date(ev.preferredDate);
  const dateLabel = date.toLocaleDateString("en-GB", { month: "short", day: "numeric", year: "numeric" });

  return (
    <div className="bg-white rounded-card p-4 border border-black/5 shadow-sm hover:shadow-md transition-shadow cursor-pointer group">
      <div className="mb-3">
        <p className="font-display font-normal text-sm text-ink leading-snug truncate">{ev.eventType}</p>
        <p className="font-ui text-xs text-olive-ui mt-0.5 truncate">{ev.contactName}</p>
      </div>
      <div className="space-y-1.5 mb-3">
        <div className="flex items-center gap-2 font-ui text-xs text-olive-ui">
          <span className="text-olive-ui/70"><IconCalendar /></span>
          <span>{dateLabel}</span>
        </div>
        <div className="flex items-center gap-2 font-ui text-xs text-olive-ui">
          <span className="text-olive-ui/70"><IconGuests /></span>
          <span>{ev.guestCount} {ev.guestCount === 1 ? "guest" : "guests"}</span>
        </div>
        {ev.activityPreference && (
          <div className="flex items-center gap-2 font-ui text-xs text-olive-ui">
            <span className="text-olive-ui/70"><IconGift /></span>
            <span className="truncate">{ev.activityPreference}</span>
          </div>
        )}
        {ev.totalAmount ? (
          <div className="font-ui text-xs font-normal text-ink mt-1">
            {ev.totalAmount.toFixed(3)}{" "}<span className="font-normal text-olive-ui">KWD</span>
          </div>
        ) : null}
      </div>
      <div className="border-t border-black/5 pt-3 flex items-center gap-1.5">
        {columnKey === "new" && (
          <>
            <button type="button" onClick={onApprove}
              className="font-ui text-xs font-normal px-3 py-1.5 rounded-tight bg-accent text-white hover:opacity-90 transition">
              Review
            </button>
            <button type="button" onClick={onReject}
              className="font-ui text-xs font-normal px-3 py-1.5 rounded-tight text-danger hover:bg-danger/8 transition">
              Reject
            </button>
          </>
        )}
        {columnKey === "awaiting" && (
          <button type="button" onClick={handleReminder} disabled={sending || sent}
            className={`font-ui text-xs font-normal px-3 py-1.5 rounded-tight transition disabled:opacity-60 ${
              sent ? "bg-info/20 text-info" : "bg-accent text-white hover:opacity-90"
            }`}>
            {sent ? "Sent!" : sending ? "Sending…" : "Send reminder"}
          </button>
        )}
        {columnKey === "confirmed" && (
          <span className="inline-flex items-center gap-1 font-ui text-xs font-normal px-2.5 py-1 rounded-pill"
            style={{ backgroundColor: "rgba(63,103,100,0.1)", color: "#3F6764" }}>
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 6l3 3 5-5" />
            </svg>
            Confirmed
          </span>
        )}
        {columnKey === "completed" && (
          <span className="inline-flex items-center gap-1 font-ui text-xs font-normal px-2.5 py-1 rounded-pill"
            style={{ backgroundColor: "rgba(94,92,62,0.08)", color: "#5E5C3E" }}>
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 6l3 3 5-5" />
            </svg>
            Completed
          </span>
        )}
        <button type="button" onClick={onView}
          className="font-ui text-xs text-olive-ui hover:text-ink transition ml-auto">
          Details →
        </button>
      </div>
    </div>
  );
}

function KanbanColumn({ col, cards, onView, onApprove, onReject, onSendReminder }: {
  col: typeof COLUMNS[0]; cards: PrivateEvent[];
  onView: (ev: PrivateEvent) => void; onApprove: (ev: PrivateEvent) => void;
  onReject: (ev: PrivateEvent) => void; onSendReminder: (ev: PrivateEvent) => Promise<void>;
}) {
  const accent = COLUMN_ACCENT[col.key];
  return (
    <div className="w-72 flex-shrink-0 flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <span className="font-ui text-sm font-normal text-ink">{col.label}</span>
        <span className="font-ui text-xs font-normal px-2.5 py-0.5 rounded-pill bg-sunken" style={{ color: accent }}>
          {cards.length}
        </span>
      </div>
      <div className="flex flex-col gap-3 min-h-[160px]">
        {cards.length === 0 ? (
          <div className="bg-sunken/50 rounded-card border border-dashed border-black/10 p-6 text-center">
            <p className="font-ui text-xs text-olive-ui">No events</p>
          </div>
        ) : cards.map(ev => (
          <EventCard key={ev.id} ev={ev} columnKey={col.key}
            onView={() => onView(ev)} onApprove={() => onApprove(ev)}
            onReject={() => onReject(ev)} onSendReminder={() => onSendReminder(ev)} />
        ))}
      </div>
    </div>
  );
}

export default function PrivateEventsPage() {
  const router = useRouter();

  const [events,  setEvents]  = useState<PrivateEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  const [selected,      setSelected]      = useState<PrivateEvent | null>(null);
  const [approveAmount, setApproveAmount] = useState("");
  const [rejectNotes,   setRejectNotes]   = useState("");
  const [updateStatus,  setUpdateStatus]  = useState("");
  const [paymentLink,   setPaymentLink]   = useState("");
  const [copied,        setCopied]        = useState(false);
  const [modal, setModal] = useState<"detail" | "approve" | "reject" | "updateStatus" | "create" | "paymentLink" | null>(null);
  const [saving,    setSaving]    = useState(false);
  const [formError, setFormError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query,      setQuery]      = useState("");
  const [showClosed, setShowClosed] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE);
  const [confirmDelete, setConfirmDelete] = useState<PrivateEvent | null>(null);

  function load() {
    setLoading(true);
    api.get<PrivateEvent[]>("/api/private-events")
      .then(setEvents).catch(e => setError(e.message)).finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  function openDetail(ev: PrivateEvent)       { setSelected(ev); setModal("detail"); }
  function openApprove(ev: PrivateEvent)      { setSelected(ev); setApproveAmount(""); setFormError(""); setModal("approve"); }
  function openReject(ev: PrivateEvent)       { setSelected(ev); setRejectNotes(""); setFormError(""); setModal("reject"); }
  function openUpdateStatus(ev: PrivateEvent) { setSelected(ev); setUpdateStatus(ev.status); setFormError(""); setModal("updateStatus"); }

  async function sendReminder(ev: PrivateEvent) {
    await api.patch(`/api/private-events/${ev.id}/status`, { status: "Approved" });
  }

  async function approve() {
    if (!selected || !approveAmount) return;
    setSaving(true); setFormError("");
    try {
      await api.patch(`/api/private-events/${selected.id}/approve`, Number(approveAmount));
      const result = await api.post<{ redirectUrl: string }>(`/api/payment/private-event/${selected.id}/admin-link`);
      setPaymentLink(result.redirectUrl); setCopied(false); load(); setModal("paymentLink");
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  async function reject() {
    if (!selected) return;
    setSaving(true); setFormError("");
    try {
      await api.patch(`/api/private-events/${selected.id}/reject`, {
        adminNotes: rejectNotes, totalAmount: null, status: "Rejected",
      });
      setModal(null); load();
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  async function doUpdateStatus() {
    if (!selected) return;
    setSaving(true); setFormError("");
    try {
      await api.patch(`/api/private-events/${selected.id}/status`, { status: updateStatus });
      setModal(null); load();
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  async function deleteEvent(ev: PrivateEvent) {
    try { await api.del(`/api/private-events/${ev.id}`); setModal(null); setConfirmDelete(null); load(); }
    catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
  }

  async function create() {
    if (!createForm.contactName || !createForm.eventType || !createForm.preferredDate) {
      setFormError("Name, event type and date are required."); return;
    }
    setSaving(true); setFormError("");
    try {
      await api.post("/api/private-events/admin", {
        contactName: createForm.contactName,
        contactEmail: createForm.contactEmail,
        contactPhone: createForm.contactPhone,
        eventType: createForm.eventType,
        preferredDate: new Date(createForm.preferredDate).toISOString(),
        alternativeDate: createForm.alternativeDate ? new Date(createForm.alternativeDate).toISOString() : null,
        guestCount: Number(createForm.guestCount),
        activityPreference: createForm.activityPreference || null,
        ageGroup: createForm.ageGroup || null,
        additionalRequirements: createForm.additionalRequirements || null,
        status: createForm.status,
        totalAmount: createForm.totalAmount ? Number(createForm.totalAmount) : null,
        adminNotes: createForm.adminNotes || null,
      });
      setModal(null); setCreateForm(EMPTY_CREATE); load();
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  const visibleEvents = searchOpen && query
    ? events.filter(e => e.contactName.toLowerCase().includes(query.toLowerCase()) || e.eventType.toLowerCase().includes(query.toLowerCase()))
    : events;

  const colCards = (col: typeof COLUMNS[0]) => visibleEvents.filter(e => col.statuses.includes(e.status));
  const closed = visibleEvents.filter(e => CLOSED_STATUSES.includes(e.status));

  if (loading) return <Spinner />;
  if (error)   return <ErrorMsg message={error} />;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-4 mb-7">
        <div>
          <h1 className="font-display text-2xl font-normal text-ink leading-tight">Private events</h1>
          <p className="font-ui text-sm text-olive-ui mt-0.5">Manage event inquiries and bookings</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => { setSearchOpen(o => !o); setQuery(""); }}
            className="w-9 h-9 flex items-center justify-center rounded-tight bg-sunken text-olive-ui hover:text-ink hover:bg-sunken/80 transition">
            <IconSearch />
          </button>
          <div className="w-px h-5 bg-black/10 mx-1" />
          <Button variant="secondary" size="sm" onClick={() => router.push("/admin/private-events/packages")}>
            Packages
          </Button>
          <Button size="sm" onClick={() => { setCreateForm(EMPTY_CREATE); setFormError(""); setModal("create"); }}>
            + New event
          </Button>
        </div>
      </div>

      {searchOpen && (
        <div className="mb-4">
          <input autoFocus type="search" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search by contact or event type…"
            className="w-full bg-white border border-black/10 rounded-tight px-3 py-2 text-sm font-ui text-ink placeholder-olive-ui focus:outline-none focus:ring-2 focus:ring-accent/40 transition" />
        </div>
      )}

      <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: "520px" }}>
        {COLUMNS.map(col => (
          <KanbanColumn key={col.key} col={col} cards={colCards(col)}
            onView={openDetail} onApprove={openApprove} onReject={openReject} onSendReminder={sendReminder} />
        ))}
      </div>

      {closed.length > 0 && (
        <div className="mt-6">
          <button type="button" onClick={() => setShowClosed(v => !v)}
            className="font-ui flex items-center gap-2 text-sm text-olive-ui hover:text-ink transition mb-4">
            <svg className={`w-3.5 h-3.5 transition-transform ${showClosed ? "rotate-90" : ""}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <span>{showClosed ? "Hide" : "Show"} closed events</span>
            <span className="font-ui text-xs font-normal px-2 py-0.5 rounded-pill bg-sunken text-brand">{closed.length}</span>
          </button>
          {showClosed && (
            <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))" }}>
              {closed.map(ev => (
                <div key={ev.id}
                  className="bg-white rounded-inner border border-black/5 p-4 opacity-60 hover:opacity-100 transition-opacity">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <p className="font-display text-sm font-normal text-ink truncate">{ev.eventType}</p>
                      <p className="font-ui text-xs text-olive-ui truncate">{ev.contactName}</p>
                    </div>
                    <Badge status={ev.status} />
                  </div>
                  <button type="button" onClick={() => openDetail(ev)}
                    className="font-ui text-xs font-normal text-olive-ui hover:text-ink transition">
                    View details →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {modal === "detail" && selected && (
        <Modal title="Event Details" onClose={() => setModal(null)} wide>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge status={selected.status} />
              {selected.totalAmount && (
                <span className="font-display text-lg font-normal text-ink">
                  {selected.totalAmount.toFixed(3)}{" "}
                  <span className="font-ui text-xs font-normal text-olive-ui">KWD</span>
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              {[
                ["Contact",    selected.contactName],
                ["Email",      selected.contactEmail],
                ["Phone",      selected.contactPhone],
                ["Event Type", selected.eventType],
                ["Date",       new Date(selected.preferredDate).toLocaleDateString("en-GB", { dateStyle: "long" })],
                ["Guests",     String(selected.guestCount)],
                ...(selected.ageGroup           ? [["Age Group",          selected.ageGroup]]           : []),
                ...(selected.activityPreference ? [["Activity",           selected.activityPreference]] : []),
                ...(selected.additionalRequirements ? [["Requirements", selected.additionalRequirements]] : []),
                ...(selected.adminNotes         ? [["Admin Notes",        selected.adminNotes]]         : []),
              ].map(([label, val]) => (
                <div key={label}>
                  <p className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-brand mb-1">{label}</p>
                  <p className="font-ui text-sm text-gray-700 leading-relaxed">{val}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-black/5">
              {selected.status === "Pending" && (
                <>
                  <Button size="sm" onClick={() => { setModal(null); openApprove(selected); }}>Approve & Set Quote</Button>
                  <Button size="sm" variant="danger" onClick={() => { setModal(null); openReject(selected); }}>Reject</Button>
                </>
              )}
              {selected.status === "Approved" && (
                <Button size="sm" variant="secondary" onClick={async () => {
                  try {
                    const result = await api.post<{ redirectUrl: string }>(`/api/payment/private-event/${selected.id}/admin-link`);
                    setPaymentLink(result.redirectUrl); setCopied(false); setModal("paymentLink");
                  } catch {}
                }}>
                  Get Payment Link
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => { openUpdateStatus(selected); }}>Change status</Button>
              <Button size="sm" variant="danger" onClick={() => { setConfirmDelete(selected); setModal(null); }}>Delete</Button>
            </div>
          </div>
        </Modal>
      )}

      {modal === "approve" && selected && (
        <Modal title="Approve & Set Quote" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <p className="font-ui text-sm text-gray-600">
              Set the quote amount for <strong className="text-ink">{selected.contactName}</strong>'s {selected.eventType}.
            </p>
            <Field label="Total Amount (KWD)">
              <input type="number" step="0.001" autoFocus className={inputCls}
                value={approveAmount} onChange={e => setApproveAmount(e.target.value)} />
            </Field>
            {formError && <p className="font-ui text-xs text-danger">{formError}</p>}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button disabled={saving || !approveAmount} onClick={approve}>{saving ? "Sending…" : "Approve & Notify"}</Button>
            </div>
          </div>
        </Modal>
      )}

      {modal === "reject" && selected && (
        <Modal title="Reject Request" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <Field label="Reason (optional — sent to customer)">
              <textarea rows={3} autoFocus className={textareaCls} value={rejectNotes}
                onChange={e => setRejectNotes(e.target.value)} />
            </Field>
            {formError && <p className="font-ui text-xs text-danger">{formError}</p>}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button variant="danger" disabled={saving} onClick={reject}>{saving ? "Sending…" : "Reject & Notify"}</Button>
            </div>
          </div>
        </Modal>
      )}

      {modal === "updateStatus" && selected && (
        <Modal title="Update Status" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <Field label="Status">
              <StatusDropdown value={updateStatus} onChange={setUpdateStatus}
                options={["Approved", "Paid", "Completed", "Cancelled"]} />
            </Field>
            {formError && <p className="font-ui text-xs text-danger">{formError}</p>}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button disabled={saving} onClick={doUpdateStatus}>{saving ? "Saving…" : "Update"}</Button>
            </div>
          </div>
        </Modal>
      )}

      {modal === "paymentLink" && paymentLink && (
        <Modal title="Payment Link Ready" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <p className="font-ui text-sm text-olive-ui">
              Copy this link and send it to the customer. It will take them directly to the payment page.
            </p>
            <div className="flex gap-2">
              <input readOnly value={paymentLink}
                className={`${inputCls} flex-1 font-mono text-xs`}
                onClick={e => (e.target as HTMLInputElement).select()} />
              <Button size="sm" onClick={() => { navigator.clipboard.writeText(paymentLink); setCopied(true); setTimeout(() => setCopied(false), 2500); }}>
                {copied ? "Copied!" : "Copy"}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {modal === "create" && (
        <Modal title="New Private Event" onClose={() => setModal(null)} wide>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Contact Name *">
                <input className={inputCls} value={createForm.contactName}
                  onChange={e => setCreateForm(f => ({ ...f, contactName: e.target.value }))} />
              </Field>
              <Field label="Phone">
                <PhoneInput label="" value={createForm.contactPhone} onChange={v => setCreateForm(f => ({ ...f, contactPhone: v }))} />
              </Field>
            </div>
            <Field label="Email">
              <input type="email" className={inputCls} value={createForm.contactEmail}
                onChange={e => setCreateForm(f => ({ ...f, contactEmail: e.target.value }))} />
            </Field>
            <Field label="Event Type *">
              <input className={inputCls} placeholder="e.g. Birthday Party, Bridal Shower, Team Building"
                value={createForm.eventType}
                onChange={e => setCreateForm(f => ({ ...f, eventType: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Preferred Date *">
                <input type="datetime-local" className={inputCls} value={createForm.preferredDate}
                  onChange={e => setCreateForm(f => ({ ...f, preferredDate: e.target.value }))} />
              </Field>
              <Field label="Alternative Date">
                <input type="datetime-local" className={inputCls} value={createForm.alternativeDate}
                  onChange={e => setCreateForm(f => ({ ...f, alternativeDate: e.target.value }))} />
              </Field>
              <Field label="Guest Count">
                <input type="number" min={1} className={inputCls} value={createForm.guestCount}
                  onChange={e => setCreateForm(f => ({ ...f, guestCount: e.target.value }))} />
              </Field>
              <Field label="Age Group">
                <input className={inputCls} placeholder="e.g. Adults, Kids, Mixed" value={createForm.ageGroup}
                  onChange={e => setCreateForm(f => ({ ...f, ageGroup: e.target.value }))} />
              </Field>
              <Field label="Status">
                <StatusDropdown value={createForm.status}
                  onChange={v => setCreateForm(f => ({ ...f, status: v }))}
                  options={["Pending", "Approved", "Paid", "Completed"]} />
              </Field>
              <Field label="Total Amount (KWD)">
                <input type="number" step="0.001" className={inputCls} value={createForm.totalAmount}
                  onChange={e => setCreateForm(f => ({ ...f, totalAmount: e.target.value }))} />
              </Field>
            </div>
            <Field label="Activity Preference">
              <input className={inputCls} placeholder="e.g. Pottery, Canvas Painting"
                value={createForm.activityPreference}
                onChange={e => setCreateForm(f => ({ ...f, activityPreference: e.target.value }))} />
            </Field>
            <Field label="Additional Requirements">
              <textarea rows={2} className={textareaCls} value={createForm.additionalRequirements}
                onChange={e => setCreateForm(f => ({ ...f, additionalRequirements: e.target.value }))} />
            </Field>
            <Field label="Admin Notes">
              <textarea rows={2} className={textareaCls} value={createForm.adminNotes}
                onChange={e => setCreateForm(f => ({ ...f, adminNotes: e.target.value }))} />
            </Field>
            {formError && <p className="font-ui text-xs text-danger">{formError}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button disabled={saving} onClick={create}>{saving ? "Creating…" : "Create Event"}</Button>
            </div>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <ConfirmDialog
          message={`Delete "${confirmDelete.eventType}" for ${confirmDelete.contactName}? This cannot be undone.`}
          onConfirm={() => deleteEvent(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
