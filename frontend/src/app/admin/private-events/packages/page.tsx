"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import {
  Button, Modal, Field, Spinner, EmptyState, ErrorMsg, ConfirmDialog,
  inputCls, textareaCls,
} from "@/components/admin/ui";

interface Package {
  id: number; title: string; description: string;
  priceFrom: number; isActive: boolean; displayOrder: number;
}

const BLANK = { title: "", description: "", priceFrom: "", isActive: true, displayOrder: 0 };

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button type="button" onClick={onChange}
      className={`relative inline-flex shrink-0 items-center w-10 h-6 rounded-pill transition-colors ${on ? "bg-brand" : "bg-sunken"}`}>
      <span className={`absolute top-1 w-4 h-4 rounded-pill bg-white shadow-sm transition-all ${on ? "left-5" : "left-1"}`} />
    </button>
  );
}

function IconChevron({ open }: { open: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
      className={`transition-transform ${open ? "rotate-180" : ""}`}>
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function ActiveSelect({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function outside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, []);
  const OPTIONS = [{ label: "Active", val: true }, { label: "Hidden", val: false }];
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(o => !o)}
        className={`${inputCls} flex items-center justify-between text-left`}>
        <span>{value ? "Active" : "Hidden"}</span>
        <IconChevron open={open} />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 w-full bg-white border border-black/8 rounded-inner shadow-lg z-50 py-1">
          {OPTIONS.map(o => (
            <button key={String(o.val)} type="button"
              onClick={() => { onChange(o.val); setOpen(false); }}
              className={`w-full text-left font-ui text-sm px-3 py-2 transition ${o.val === value ? "bg-sunken text-ink" : "text-ink hover:bg-sunken/60"}`}>
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PackagesPage() {
  const router = useRouter();
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error,   setError]     = useState("");
  const [modal,   setModal]     = useState<"create" | "edit" | null>(null);
  const [selected, setSelected] = useState<Package | null>(null);
  const [form, setForm]         = useState({ ...BLANK });
  const [saving, setSaving]     = useState(false);
  const [formError, setFormError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Package | null>(null);

  function load() {
    setLoading(true);
    api.get<Package[]>("/api/private-event-packages/admin/all")
      .then(setPackages).catch(e => setError(e.message)).finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  function fc(k: string, v: unknown) { setForm(f => ({ ...f, [k]: v })); }

  function openCreate() {
    setForm({ ...BLANK }); setSelected(null); setFormError(""); setModal("create");
  }
  function openEdit(p: Package) {
    setForm({ title: p.title, description: p.description, priceFrom: String(p.priceFrom), isActive: p.isActive, displayOrder: p.displayOrder });
    setSelected(p); setFormError(""); setModal("edit");
  }

  async function save() {
    if (!form.title) { setFormError("Title is required."); return; }
    setSaving(true); setFormError("");
    const payload = {
      title: form.title, description: form.description,
      priceFrom: Number(form.priceFrom), isActive: form.isActive, displayOrder: Number(form.displayOrder),
    };
    try {
      if (selected) await api.put(`/api/private-event-packages/${selected.id}`, payload);
      else          await api.post("/api/private-event-packages", payload);
      setModal(null); load();
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Save failed"); }
    finally { setSaving(false); }
  }

  async function del(p: Package) {
    await api.del(`/api/private-event-packages/${p.id}`);
    setConfirmDelete(null); load();
  }

  async function toggleActive(p: Package) {
    await api.put(`/api/private-event-packages/${p.id}`, {
      title: p.title, description: p.description,
      priceFrom: p.priceFrom, isActive: !p.isActive, displayOrder: p.displayOrder,
    });
    load();
  }

  if (loading) return <Spinner />;
  if (error)   return <ErrorMsg message={error} />;

  const sorted = [...packages].sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-[6px] mb-1">
            <button type="button" onClick={() => router.push("/admin/private-events")}
              className="font-ui text-[13px] text-olive-ui hover:text-ink transition">
              Private events
            </button>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-olive-ui">
              <path d="M5 3l4 4-4 4" />
            </svg>
            <span className="font-ui text-[13px] text-olive-ui">Packages</span>
          </div>
          <h1 className="font-display font-normal text-[32px] leading-tight text-ink tracking-[-0.8px]">Packages</h1>
          <p className="font-ui text-sm text-olive-ui mt-0.5">
            Define the event packages shown to customers on the private events page.
          </p>
        </div>
        <button type="button" onClick={openCreate}
          className="flex items-center gap-2 font-ui text-sm font-normal px-[18px] py-2.5 rounded-pill bg-ink text-cream hover:opacity-90 transition shrink-0">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M9 3v12M3 9h12" />
          </svg>
          New package
        </button>
      </div>

      {sorted.length === 0 ? (
        <EmptyState message='No packages yet. Click "New package" to add one.' />
      ) : (
        <div className="flex flex-col gap-3">
          {sorted.map(p => (
            <div key={p.id}
              className={`bg-white rounded-card shadow-[0px_8px_20px_-6px_rgba(27,25,21,0.05),0px_1px_2px_0px_rgba(27,25,21,0.04)] p-5 flex items-start gap-5 transition-opacity ${!p.isActive ? "opacity-50" : ""}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="font-display font-normal text-[18px] text-ink leading-snug">{p.title}</p>
                  {!p.isActive && (
                    <span className="font-ui text-[11px] text-olive-ui bg-sunken px-2 py-0.5 rounded-pill">Hidden</span>
                  )}
                </div>
                <p className="font-ui text-sm text-olive-ui leading-relaxed line-clamp-2">{p.description}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-ui text-xs text-olive-ui mb-0.5">From</p>
                <p className="font-display font-normal text-[18px] text-ink leading-none">
                  {p.priceFrom.toFixed(3)} <span className="font-ui text-xs text-olive-ui">KWD</span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Toggle on={p.isActive} onChange={() => toggleActive(p)} />
                <button type="button" onClick={() => openEdit(p)}
                  className="font-ui text-sm font-normal text-ink hover:opacity-70 transition px-[14px] py-2 rounded-pill border border-black/10">
                  Edit
                </button>
                <button type="button" onClick={() => setConfirmDelete(p)}
                  className="font-ui text-sm font-normal text-danger hover:opacity-70 transition px-[14px] py-2 rounded-pill border border-danger/20">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal title={selected ? "Edit Package" : "New Package"} onClose={() => setModal(null)}>
          <div className="space-y-3">
            <Field label="Title">
              <input className={inputCls} value={form.title} onChange={e => fc("title", e.target.value)} />
            </Field>
            <Field label="Description">
              <textarea rows={3} className={textareaCls} value={form.description} onChange={e => fc("description", e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Price From (KWD)">
                <input type="number" step="0.001" className={inputCls} value={form.priceFrom} onChange={e => fc("priceFrom", e.target.value)} />
              </Field>
              <Field label="Display Order">
                <input type="number" className={inputCls} value={form.displayOrder} onChange={e => fc("displayOrder", e.target.value)} />
              </Field>
              <Field label="Visibility">
                <ActiveSelect value={form.isActive as boolean} onChange={v => fc("isActive", v)} />
              </Field>
            </div>
            {formError && <p className="font-ui text-xs text-danger">{formError}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button disabled={saving} onClick={save}>{saving ? "Saving…" : "Save Package"}</Button>
            </div>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <ConfirmDialog
          message={`Delete "${confirmDelete.title}"? This cannot be undone.`}
          onConfirm={() => del(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
