"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import {
  PageHeader, Table, Td, Badge, Button, Modal, Field,
  textareaCls, Spinner, EmptyState, ErrorMsg, FilterSelect,
} from "@/components/admin/ui";

interface CorporateInquiry {
  id: number; companyName: string; contactName: string;
  contactEmail: string; contactPhone: string;
  eventDate?: string; serviceType: string;
  budgetRange?: string; additionalNotes?: string;
  status: string; adminNotes?: string; createdAt: string;
}

const STATUSES = ["", "New", "InProgress", "Quoted", "Closed"];
const UPDATE_STATUSES = ["New", "InProgress", "Quoted", "Closed"];

function StatusDropdown({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="font-ui w-full text-sm bg-sunken text-left rounded-tight border border-black/10 px-3 py-2 flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-accent/30">
        <span className={value ? "text-ink" : "text-olive-ui"}>{value || "Select status…"}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 4l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-black/10 rounded-tight shadow-card overflow-hidden">
          {UPDATE_STATUSES.map(s => (
            <button key={s} type="button" onClick={() => { onChange(s); setOpen(false); }}
              className={`font-ui w-full text-left text-sm px-3 py-2 hover:bg-sunken transition ${value === s ? "text-accent" : "text-ink"}`}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CorporatePage() {
  const [inquiries, setInquiries]   = useState<CorporateInquiry[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");
  const [statusFilter, setStatusFilter] = useState("New");
  const [selected, setSelected]     = useState<CorporateInquiry | null>(null);
  const [updateStatus, setUpdateStatus] = useState("");
  const [updateNotes, setUpdateNotes]   = useState("");
  const [modal, setModal]           = useState<"detail" | "update" | null>(null);
  const [saving, setSaving]         = useState(false);
  const [formError, setFormError]   = useState("");

  function load() {
    setLoading(true);
    const qs = statusFilter ? `?status=${statusFilter}` : "";
    api.get<CorporateInquiry[]>(`/api/corporate-inquiries${qs}`)
      .then(setInquiries).catch(e => setError(e.message)).finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [statusFilter]);

  function openDetail(i: CorporateInquiry) { setSelected(i); setModal("detail"); }
  function openUpdate(i: CorporateInquiry) {
    setSelected(i); setUpdateStatus(i.status);
    setUpdateNotes(i.adminNotes ?? ""); setFormError(""); setModal("update");
  }

  async function save() {
    if (!selected) return;
    setSaving(true); setFormError("");
    try {
      await api.put(`/api/corporate-inquiries/${selected.id}`, { status: updateStatus, adminNotes: updateNotes });
      setModal(null); load();
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  if (loading) return <Spinner />;
  if (error) return <ErrorMsg message={error} />;

  return (
    <div>
      <PageHeader title="Corporate Inquiries" action={
        <FilterSelect value={statusFilter} onChange={setStatusFilter}
          options={STATUSES.map(s => ({ value: s, label: s || "All" }))} />
      } />

      {inquiries.length === 0 ? <EmptyState message="No inquiries found." /> : (
        <Table headers={["Company", "Contact", "Service", "Date", "Budget", "Status", "Actions"]}>
          {inquiries.map(i => (
            <tr key={i.id}>
              <Td><p className="font-normal">{i.companyName}</p></Td>
              <Td>
                <p>{i.contactName}</p>
                <p className="text-xs text-gray-400">{i.contactEmail}</p>
              </Td>
              <Td>{i.serviceType}</Td>
              <Td>{i.eventDate ? new Date(i.eventDate).toLocaleDateString("en-GB") : "—"}</Td>
              <Td>{i.budgetRange ?? "—"}</Td>
              <Td><Badge status={i.status} /></Td>
              <Td>
                <div className="flex gap-1">
                  <Button size="sm" variant="secondary" onClick={() => openDetail(i)}>View</Button>
                  <Button size="sm" onClick={() => openUpdate(i)}>Update</Button>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      {modal === "detail" && selected && (
        <Modal title="Inquiry Details" onClose={() => setModal(null)}>
          <div className="space-y-3 text-sm">
            {[
              ["Company", selected.companyName],
              ["Contact", selected.contactName],
              ["Email", selected.contactEmail],
              ["Phone", selected.contactPhone],
              ["Service", selected.serviceType],
              ["Event Date", selected.eventDate ? new Date(selected.eventDate).toLocaleDateString("en-GB") : "—"],
              ["Budget", selected.budgetRange ?? "—"],
              ["Notes", selected.additionalNotes ?? "—"],
              ["Admin Notes", selected.adminNotes ?? "—"],
            ].map(([label, val]) => (
              <div key={label} className="flex gap-3">
                <span className="text-gray-500 w-32 shrink-0">{label}</span>
                <span className="text-gray-800">{val}</span>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {modal === "update" && selected && (
        <Modal title="Update Inquiry" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <Field label="Status">
              <StatusDropdown value={updateStatus} onChange={setUpdateStatus} />
            </Field>
            <Field label="Internal Notes">
              <textarea rows={4} className={textareaCls} value={updateNotes} onChange={e => setUpdateNotes(e.target.value)} />
            </Field>
            {formError && <ErrorMsg message={formError} />}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button disabled={saving} onClick={save}>{saving ? "Saving…" : "Save"}</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
