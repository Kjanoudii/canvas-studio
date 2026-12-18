"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import {
  PageHeader, Table, Td, Badge, Button, Modal, Spinner, EmptyState, ErrorMsg, FilterSelect,
  textareaCls,
} from "@/components/admin/ui";

interface Application {
  id: number; name: string; email: string; phone?: string;
  type: string; portfolioUrl?: string; socialLinks?: string;
  message: string; status: string; adminNotes?: string; createdAt: string;
}

const STATUSES = ["", "New", "Reviewing", "Approved", "Rejected"];

function StatusDropdown({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const opts = STATUSES.filter(Boolean);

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
          {opts.map(s => (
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

export default function CollaboratePage() {
  const [items, setItems]           = useState<Application[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected]     = useState<Application | null>(null);
  const [updateForm, setUpdateForm] = useState({ status: "", adminNotes: "" });
  const [saving, setSaving]         = useState(false);

  function load() {
    setLoading(true);
    const qs = statusFilter ? `?status=${statusFilter}` : "";
    api.get<Application[]>(`/api/collaborate${qs}`)
      .then(setItems).catch(e => setError(e.message)).finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [statusFilter]);

  function open(a: Application) {
    setSelected(a);
    setUpdateForm({ status: a.status, adminNotes: a.adminNotes ?? "" });
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    try {
      await api.patch(`/api/collaborate/${selected.id}/status`, {
        status: updateForm.status,
        adminNotes: updateForm.adminNotes || null,
      });
      setSelected(null); load();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Failed to update");
    } finally { setSaving(false); }
  }

  if (loading) return <Spinner />;
  if (error) return <ErrorMsg message={error} />;

  return (
    <div>
      <PageHeader title="Collaborate Applications" action={
        <FilterSelect value={statusFilter} onChange={setStatusFilter}
          options={STATUSES.map(s => ({ value: s, label: s || "All Statuses" }))} />
      } />

      {items.length === 0 ? <EmptyState message="No applications yet." /> : (
        <Table headers={["Name", "Email", "Type", "Status", "Submitted", ""]}>
          {items.map(a => (
            <tr key={a.id}>
              <Td>
                <p className="font-normal">{a.name}</p>
                {a.phone && <p className="text-xs text-gray-400">{a.phone}</p>}
              </Td>
              <Td>{a.email}</Td>
              <Td><span className="font-ui text-xs bg-sunken text-olive-ui px-2 py-0.5 rounded-pill">{a.type}</span></Td>
              <Td><Badge status={a.status} /></Td>
              <Td>{new Date(a.createdAt).toLocaleDateString("en-GB")}</Td>
              <Td><Button size="sm" variant="secondary" onClick={() => open(a)}>Review</Button></Td>
            </tr>
          ))}
        </Table>
      )}

      {selected && (
        <Modal title={`Application — ${selected.name}`} onClose={() => setSelected(null)}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-400">Email:</span> <span className="font-normal">{selected.email}</span></div>
              {selected.phone && <div><span className="text-gray-400">Phone:</span> <span className="font-normal">{selected.phone}</span></div>}
              <div><span className="text-gray-400">Type:</span> <span className="font-normal">{selected.type}</span></div>
              <div><span className="text-gray-400">Submitted:</span> <span className="font-normal">{new Date(selected.createdAt).toLocaleDateString("en-GB")}</span></div>
            </div>
            {selected.portfolioUrl && (
              <div className="text-sm">
                <span className="text-gray-400">Portfolio: </span>
                <a href={selected.portfolioUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">{selected.portfolioUrl}</a>
              </div>
            )}
            {selected.socialLinks && (
              <div className="text-sm"><span className="text-gray-400">Social: </span>{selected.socialLinks}</div>
            )}
            <div className="bg-sunken rounded-tight p-3 text-sm">
              <p className="text-xs text-gray-400 mb-1">Message</p>
              <p className="whitespace-pre-wrap">{selected.message}</p>
            </div>

            <div className="border-t border-black/5 pt-4 space-y-3">
              <div>
                <label className="block font-ui text-xs text-gray-500 mb-1">Status</label>
                <StatusDropdown value={updateForm.status} onChange={v => setUpdateForm(f => ({ ...f, status: v }))} />
              </div>
              <div>
                <label className="block font-ui text-xs text-gray-500 mb-1">Internal notes</label>
                <textarea rows={3} value={updateForm.adminNotes}
                  onChange={e => setUpdateForm(f => ({ ...f, adminNotes: e.target.value }))}
                  className={textareaCls} />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
                <Button disabled={saving} onClick={save}>{saving ? "Saving…" : "Save"}</Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
