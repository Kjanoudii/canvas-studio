"use client";
import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import {
  Badge, Button, Modal, Field, Spinner, EmptyState, ErrorMsg, ConfirmDialog,
  inputCls, textareaCls,
} from "@/components/admin/ui";
import ImageUpload from "@/components/ImageUpload";

interface WalkIn {
  id: number; title: string; description: string;
  startingPrice: number; durationMinutes: number; ageMin?: number;
  materialsIncluded: string; imageUrls: string[];
  isAvailable: boolean; displayOrder: number;
}

interface RevenueEntry { id: number; date: string; amount: number; notes?: string; }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BLANK: Record<string, any> = {
  title: "", description: "", startingPrice: 0, durationMinutes: 60,
  ageMin: "", materialsIncluded: "", imageUrls: [] as string[], displayOrder: 0,
};

function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L13 13" />
    </svg>
  );
}

function IconPlaceholder() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className="text-canvas-500">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}

function ActivityRow({ w, onEdit, onToggle, onDelete }: {
  w: WalkIn; onEdit: () => void; onToggle: () => void; onDelete: () => void;
}) {
  const cover = w.imageUrls?.[0];
  const price = w.startingPrice.toFixed(3);
  return (
    <div className="flex items-center gap-4 py-4 px-5">
      <div className="w-14 h-14 rounded-inner shrink-0 overflow-hidden bg-sunken flex items-center justify-center">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt={w.title} className="w-full h-full object-cover" />
        ) : <IconPlaceholder />}
      </div>
      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <p className="font-display font-normal text-base text-ink leading-tight truncate">{w.title}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-ui text-xs font-normal bg-sunken text-olive-ui rounded-tight px-2 py-0.5">
            {price} KWD{w.durationMinutes ? ` / ${w.durationMinutes}min` : ""}
          </span>
          {w.ageMin && (
            <span className="font-ui text-xs font-normal bg-sunken text-olive-ui rounded-tight px-2 py-0.5">
              {w.ageMin}+ yrs
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button type="button" onClick={onToggle} title={w.isAvailable ? "Set unavailable" : "Set available"} className="focus:outline-none">
          <Badge status={w.isAvailable ? "Active" : "Inactive"} />
        </button>
        <Button variant="secondary" size="sm" onClick={onEdit}>Edit</Button>
        <button type="button" onClick={onDelete} title="Delete"
          className="font-ui w-7 h-7 rounded-tight flex items-center justify-center transition hover:bg-danger/10 text-olive-ui hover:text-danger">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 4h12M5 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1M13 4l-1 9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1L3 4" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function ActivityDropdown({ items, value, onChange }: {
  items: WalkIn[]; value: number | ""; onChange: (id: number | "") => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = items.find(i => i.id === value);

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
        className="font-ui w-full text-sm bg-sunken text-left rounded-tight border border-black/5 px-3 py-2 flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-accent/30">
        <span className={selected ? "text-ink" : "text-olive-ui"}>{selected ? selected.title : "Select activity…"}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 4l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-black/10 rounded-tight shadow-card overflow-hidden max-h-48 overflow-y-auto">
          <button type="button" onClick={() => { onChange(""); setOpen(false); }}
            className="font-ui w-full text-left text-sm px-3 py-2 text-olive-ui hover:bg-sunken transition">
            Select activity…
          </button>
          {items.map(w => (
            <button key={w.id} type="button" onClick={() => { onChange(w.id); setOpen(false); }}
              className={`font-ui w-full text-left text-sm px-3 py-2 hover:bg-sunken transition ${value === w.id ? "text-accent" : "text-ink"}`}>
              {w.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function WalkInsPage() {
  const [items, setItems]           = useState<WalkIn[]>([]);
  const [revenues, setRevenues]     = useState<RevenueEntry[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery]           = useState("");
  const [modal, setModal]           = useState<"create" | "edit" | null>(null);
  const [selected, setSelected]     = useState<WalkIn | null>(null);
  const [form, setForm]             = useState({ ...BLANK });
  const [saving, setSaving]         = useState(false);
  const [formError, setFormError]   = useState("");
  const [confirmDelete, setConfirmDelete] = useState<WalkIn | null>(null);
  const [logActivityId, setLogActivityId] = useState<number | "">("");
  const [guestCount, setGuestCount]       = useState(1);
  const [revDate]                         = useState(() => new Date().toISOString().split("T")[0]);
  const [revSaving, setRevSaving]         = useState(false);
  const [revError, setRevError]           = useState("");

  function load() {
    setLoading(true);
    Promise.all([
      api.get<WalkIn[]>("/api/walk-in-activities/admin/all"),
      api.get<RevenueEntry[]>("/api/walk-in-revenue"),
    ])
      .then(([w, r]) => { setItems(w); setRevenues(r); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  async function logWalkIn(e: React.FormEvent) {
    e.preventDefault();
    if (!logActivityId) return;
    const activity = items.find(i => i.id === logActivityId);
    if (!activity) return;
    setRevSaving(true); setRevError("");
    try {
      const amount = activity.startingPrice * guestCount;
      await api.post("/api/walk-in-revenue", {
        date: revDate, amount,
        notes: `${activity.title} × ${guestCount}`,
      });
      setGuestCount(1); load();
    } catch (err: unknown) {
      setRevError(err instanceof Error ? err.message : "Failed to log walk-in.");
    } finally { setRevSaving(false); }
  }

  function openCreate() { setForm({ ...BLANK }); setSelected(null); setFormError(""); setModal("create"); }
  function openEdit(w: WalkIn) {
    setForm({
      title: w.title, description: w.description,
      startingPrice: w.startingPrice, durationMinutes: w.durationMinutes,
      ageMin: w.ageMin?.toString() ?? "",
      materialsIncluded: w.materialsIncluded,
      imageUrls: w.imageUrls, displayOrder: w.displayOrder,
    });
    setSelected(w); setFormError(""); setModal("edit");
  }

  function fc(k: string, v: unknown) { setForm(f => ({ ...f, [k]: v })); }

  function payload(isEdit = false) {
    return {
      title: form.title, description: form.description,
      startingPrice: Number(form.startingPrice), durationMinutes: Number(form.durationMinutes),
      ageMin: form.ageMin ? Number(form.ageMin) : null,
      materialsIncluded: form.materialsIncluded,
      imageUrls: form.imageUrls, displayOrder: Number(form.displayOrder),
      ...(isEdit ? { isAvailable: selected?.isAvailable ?? true } : {}),
    };
  }

  async function save() {
    setSaving(true); setFormError("");
    try {
      if (selected) await api.put(`/api/walk-in-activities/${selected.id}`, payload(true));
      else await api.post("/api/walk-in-activities", payload());
      setModal(null); load();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "Save failed");
    } finally { setSaving(false); }
  }

  async function toggleAvailable(w: WalkIn) {
    try {
      await api.put(`/api/walk-in-activities/${w.id}`, {
        title: w.title, description: w.description,
        startingPrice: w.startingPrice, durationMinutes: w.durationMinutes,
        ageMin: w.ageMin ?? null, materialsIncluded: w.materialsIncluded,
        imageUrls: w.imageUrls, displayOrder: w.displayOrder,
        isAvailable: !w.isAvailable,
      });
      load();
    } catch { /* silent */ }
  }

  async function del(w: WalkIn) {
    await api.del(`/api/walk-in-activities/${w.id}`);
    setConfirmDelete(null); load();
  }

  if (loading) return <Spinner />;
  if (error) return <ErrorMsg message={error} />;

  const sortedAll   = [...items].sort((a, b) => a.displayOrder - b.displayOrder);
  const sortedItems = searchOpen && query
    ? sortedAll.filter(w => w.title.toLowerCase().includes(query.toLowerCase()))
    : sortedAll;
  const selectedActivity = items.find(i => i.id === logActivityId);

  return (
    <div className="flex gap-6 items-start min-h-0">

      {/* LEFT: Activity list */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display font-normal text-xl text-ink">Walk-in Activities</h1>
            <p className="font-ui text-sm text-olive-ui mt-0.5">Manage your drop-in activity offerings</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => { setSearchOpen(o => !o); setQuery(""); }}
              className="w-8 h-8 rounded-tight flex items-center justify-center text-olive-ui hover:bg-sunken transition">
              <IconSearch />
            </button>
            <Button size="sm" onClick={openCreate}>+ New activity</Button>
          </div>
        </div>

        {searchOpen && (
          <div className="mb-4">
            <input autoFocus type="search" value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Search activities…"
              className="w-full bg-white border border-black/10 rounded-tight px-3 py-2 text-sm font-ui text-ink placeholder-olive-ui focus:outline-none focus:ring-2 focus:ring-accent/40 transition" />
          </div>
        )}

        {sortedItems.length === 0 ? (
          <EmptyState message="No walk-in activities yet." />
        ) : (
          <div className="bg-white rounded-card border border-black/5 divide-y divide-black/5">
            {sortedItems.map(w => (
              <ActivityRow key={w.id} w={w}
                onEdit={() => openEdit(w)}
                onToggle={() => toggleAvailable(w)}
                onDelete={() => setConfirmDelete(w)} />
            ))}
          </div>
        )}
      </div>

      {/* RIGHT: Log walk-in panel */}
      <div className="w-80 shrink-0">
        <div className="sticky top-6 bg-white rounded-card border border-black/5 p-5 space-y-4">
          <h2 className="font-display font-normal text-base text-ink">Log walk-in</h2>
          <form onSubmit={logWalkIn} className="space-y-4">
            <div className="space-y-1.5">
              <label className="font-ui block text-[11px] font-normal uppercase tracking-[0.08em] text-brand">
                Activity
              </label>
              <ActivityDropdown items={sortedItems} value={logActivityId} onChange={setLogActivityId} />
              {selectedActivity && (
                <p className="font-ui text-xs text-olive-ui">
                  {selectedActivity.startingPrice.toFixed(3)} KWD × {guestCount} ={" "}
                  <span className="font-normal text-ink">
                    {(selectedActivity.startingPrice * guestCount).toFixed(3)} KWD
                  </span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="font-ui block text-[11px] font-normal uppercase tracking-[0.08em] text-brand">
                Guests
              </label>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setGuestCount(c => Math.max(1, c - 1))}
                  className="w-8 h-8 rounded-tight bg-sunken text-ink font-ui font-normal flex items-center justify-center hover:bg-black/10 transition">
                  −
                </button>
                <span className="font-display font-normal text-base text-ink w-8 text-center tabular-nums">
                  {guestCount}
                </span>
                <button type="button" onClick={() => setGuestCount(c => c + 1)}
                  className="w-8 h-8 rounded-tight bg-sunken text-ink font-ui font-normal flex items-center justify-center hover:bg-black/10 transition">
                  +
                </button>
              </div>
            </div>

            {revError && <p className="font-ui text-xs text-danger">{revError}</p>}
            <button type="submit" disabled={revSaving || !logActivityId}
              className="font-ui w-full py-2.5 rounded-pill bg-accent text-white text-sm font-normal transition hover:opacity-90 disabled:opacity-50">
              {revSaving ? "Logging…" : "Log walk-in"}
            </button>
          </form>

          <div className="border-t border-black/5" />

          <div className="space-y-2">
            <p className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-brand">Recent walk-ins</p>
            {revenues.length === 0 ? (
              <p className="font-ui text-xs text-olive-ui">No entries yet.</p>
            ) : (
              <div className="space-y-0 -mx-1">
                <div className="grid grid-cols-[1fr_auto] gap-x-3 px-1 pb-1">
                  <span className="font-ui text-[10px] font-normal uppercase tracking-[0.08em] text-olive-ui">Activity</span>
                  <span className="font-ui text-[10px] font-normal uppercase tracking-[0.08em] text-olive-ui text-right">Total</span>
                </div>
                {revenues.slice(0, 10).map(r => (
                  <div key={r.id} className="grid grid-cols-[1fr_auto] gap-x-3 px-1 py-1.5 rounded-tight hover:bg-sunken transition group">
                    <div className="min-w-0">
                      <p className="font-ui text-xs text-ink truncate">{r.notes ?? "—"}</p>
                      <p className="font-ui text-[10px] text-olive-ui">
                        {new Date(r.date + "T00:00:00").toLocaleDateString("en-GB", { month: "short", day: "numeric" })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-ui text-xs font-normal text-ink tabular-nums">{r.amount.toFixed(3)}</span>
                      <button type="button" onClick={() => api.del(`/api/walk-in-revenue/${r.id}`).then(load)}
                        className="opacity-0 group-hover:opacity-100 w-4 h-4 flex items-center justify-center text-olive-ui hover:text-danger transition" title="Delete">
                        <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <path d="M4 4l8 8M12 4l-8 8" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {modal && (
        <Modal title={selected ? "Edit Activity" : "New Activity"} onClose={() => setModal(null)} wide>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Title"><input className={inputCls} value={form.title} onChange={e => fc("title", e.target.value)} /></Field>
              <Field label="Starting Price (KWD)"><input type="number" step="0.001" className={inputCls} value={form.startingPrice} onChange={e => fc("startingPrice", e.target.value)} /></Field>
              <Field label="Description" className="col-span-2"><textarea rows={3} className={textareaCls} value={form.description} onChange={e => fc("description", e.target.value)} /></Field>
              <Field label="Duration (min)"><input type="number" className={inputCls} value={form.durationMinutes} onChange={e => fc("durationMinutes", e.target.value)} /></Field>
              <Field label="Min Age"><input type="number" className={inputCls} value={form.ageMin} onChange={e => fc("ageMin", e.target.value)} /></Field>
              <Field label="Materials Included" className="col-span-2"><input className={inputCls} value={form.materialsIncluded} onChange={e => fc("materialsIncluded", e.target.value)} /></Field>
              <Field label="Display Order"><input type="number" className={inputCls} value={form.displayOrder} onChange={e => fc("displayOrder", e.target.value)} /></Field>
            </div>
            <Field label="Images"><ImageUpload value={form.imageUrls} onChange={urls => fc("imageUrls", urls)} max={6} /></Field>
            {formError && <ErrorMsg message={formError} />}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button disabled={saving} onClick={save}>{saving ? "Saving…" : "Save Activity"}</Button>
            </div>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <ConfirmDialog
          message={`Remove "${confirmDelete.title}"? This cannot be undone.`}
          onConfirm={() => del(confirmDelete)}
          onCancel={() => setConfirmDelete(null)} />
      )}
    </div>
  );
}
