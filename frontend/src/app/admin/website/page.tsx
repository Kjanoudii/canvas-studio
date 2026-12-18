"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import {
  Button, Modal, Field, Spinner, ErrorMsg, ConfirmDialog,
  inputCls, textareaCls,
} from "@/components/admin/ui";

function MediaInput({
  label, value, onChange, accept = "image/*",
}: {
  label: string; value: string; onChange: (url: string) => void; accept?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); setErr("");
    try {
      const { url } = await api.upload(file);
      onChange(url);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const isImage = /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(value);
  const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(value);

  return (
    <Field label={label}>
      <div className="space-y-2">
        <div className="flex gap-2">
          <input className={`${inputCls} flex-1 font-mono text-xs`} value={value}
            onChange={e => onChange(e.target.value)} placeholder="Upload a file or paste a URL" />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
            className="shrink-0 font-ui text-xs px-3 py-2 bg-sunken border border-black/10 hover:border-black/20 text-brand rounded-tight transition disabled:opacity-50 whitespace-nowrap">
            {uploading ? "Uploading…" : "Upload"}
          </button>
          <input ref={fileRef} type="file" accept={accept} className="hidden" onChange={handleFile} />
        </div>
        {err && <p className="font-ui text-xs text-danger">{err}</p>}
        {isImage && value && <img src={value} alt="" className="h-16 w-auto rounded-tight object-cover border border-black/[0.08]" />}
        {isVideo && value && <p className="font-ui text-xs text-olive-ui">Video ready ✓</p>}
      </div>
    </Field>
  );
}

interface ContentBlock {
  id: number; page: string; section: string; type: string;
  contentJson: string; order: number; isVisible: boolean; updatedAt: string;
}

const PAGES: { label: string; key: string }[] = [
  { label: "Home",           key: "home" },
  { label: "About",          key: "about" },
  { label: "Workshops",      key: "workshops" },
  { label: "Private events", key: "private-events" },
  { label: "Walk-ins",       key: "walk-ins" },
  { label: "Shop",           key: "shop" },
  { label: "Contact",        key: "contact" },
  { label: "Gallery",        key: "gallery" },
  { label: "Blog",           key: "blog" },
  { label: "Press",          key: "press" },
];

type SectionType = "text" | "image" | "gallery" | "cta" | "hero" | "features";
const BLANK_EDIT_FORM = { section: "", type: "text" as SectionType, contentJson: "{}" };

type FieldDef =
  | { kind: "text";     key: string; label: string }
  | { kind: "textarea"; key: string; label: string }
  | { kind: "media";    key: string; label: string; accept?: string }
  | { kind: "url";      key: string; label: string };

const PAGE_SCHEMA: Record<string, Record<string, FieldDef[]>> = {
  home: {
    hero: [
      { kind: "media",    key: "videoUrl",        label: "Video",                 accept: "video/mp4,video/webm,video/*" },
      { kind: "media",    key: "fallbackImageUrl", label: "Fallback image (shows before video loads)", accept: "image/*" },
      { kind: "media",    key: "rightImageUrl",    label: "Right panel — parallax image", accept: "image/*" },
    ],
    products: [
      { kind: "text",     key: "eyebrow",  label: "Eyebrow label" },
      { kind: "text",     key: "heading",  label: "Heading" },
      { kind: "textarea", key: "body1",    label: "Body paragraph 1" },
      { kind: "textarea", key: "body2",    label: "Body paragraph 2" },
      { kind: "text",     key: "ctaLabel", label: "Button label" },
    ],
  },
  about: {
    hero: [
      { kind: "text", key: "subheading", label: "Eyebrow" },
      { kind: "text", key: "heading",    label: "Heading" },
    ],
  },
  workshops: {
    hero: [
      { kind: "text", key: "subheading", label: "Eyebrow" },
      { kind: "text", key: "heading",    label: "Heading" },
    ],
  },
  "walk-ins": {
    hero: [
      { kind: "text",     key: "subheading", label: "Eyebrow" },
      { kind: "text",     key: "heading",    label: "Heading" },
      { kind: "textarea", key: "body",       label: "Body text" },
    ],
  },
  "private-events": {
    hero: [
      { kind: "text",     key: "subheading", label: "Eyebrow" },
      { kind: "text",     key: "heading",    label: "Heading" },
      { kind: "textarea", key: "body",       label: "Body text" },
    ],
  },
  contact: {
    info: [
      { kind: "text", key: "subheading", label: "Eyebrow" },
      { kind: "text", key: "heading",    label: "Heading" },
      { kind: "text", key: "address",    label: "Address" },
      { kind: "text", key: "hours",      label: "Studio hours" },
      { kind: "text", key: "phone",      label: "Phone (e.g. +965 999 24556)" },
      { kind: "text", key: "email",      label: "Email" },
      { kind: "text", key: "whatsapp",   label: "WhatsApp number (digits only, e.g. 96599924556)" },
    ],
  },
};

function EyeVisible() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 8s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2"/>
    </svg>
  );
}

function EyeHidden() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.4 13.4L2.6 2.6"/>
      <path d="M6.1 6.2a2 2 0 002.7 2.7M9.4 9.5C8.7 9.8 7.9 10 7 10c-4 0-6-5-6-5a12 12 0 013-3.6"/>
      <path d="M4.5 3.1A11.5 11.5 0 017 3c4 0 7 5 7 5a11.7 11.7 0 01-2.1 2.6"/>
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 4h12M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1M13 4l-1 9a1 1 0 01-1 1H5a1 1 0 01-1-1L3 4"/>
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h10a1 1 0 001-1v-3M9 2h5v5M14 2l-7 7"/>
    </svg>
  );
}

function ContentFields({ page, section, value, onChange }: {
  page: string; section: string; value: string; onChange: (json: string) => void;
}) {
  let parsed: Record<string, unknown> = {};
  try { parsed = JSON.parse(value); } catch {}

  function set(key: string, val: unknown) { onChange(JSON.stringify({ ...parsed, [key]: val })); }

  const fields = PAGE_SCHEMA[page]?.[section];
  if (fields) {
    return (
      <div className="space-y-4">
        {fields.map(f => {
          const val = String(parsed[f.key] ?? "");
          if (f.kind === "media") return <MediaInput key={f.key} label={f.label} value={val} onChange={v => set(f.key, v)} accept={f.accept} />;
          if (f.kind === "textarea") return (
            <Field key={f.key} label={f.label}><textarea rows={3} className={textareaCls} value={val} onChange={e => set(f.key, e.target.value)} /></Field>
          );
          return <Field key={f.key} label={f.label}><input className={inputCls} value={val} onChange={e => set(f.key, e.target.value)} /></Field>;
        })}
      </div>
    );
  }

  return (
    <Field label="Content (JSON)">
      <textarea rows={8} className={`${textareaCls} font-mono text-xs`} value={value} onChange={e => onChange(e.target.value)} />
      <p className="font-ui text-xs text-olive-ui mt-1">This section has no defined schema yet — editing raw JSON.</p>
    </Field>
  );
}

function SectionRow({ block, isDragOver, onToggleVisible, onEdit, onDelete, onDragStart, onDragOver, onDrop, onDragEnd }: {
  block: ContentBlock; isDragOver: boolean;
  onToggleVisible: () => void; onEdit: () => void; onDelete: () => void;
  onDragStart: () => void; onDragOver: (e: React.DragEvent) => void; onDrop: () => void; onDragEnd: () => void;
}) {
  return (
    <div draggable onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop} onDragEnd={onDragEnd}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-inner bg-white border transition-all ${
        isDragOver ? "border-accent/60 bg-accent/5 shadow-sm" : "border-black/5 hover:border-black/10"
      }`}>
      <span title="Drag to reorder" className="text-gray-300 select-none cursor-grab active:cursor-grabbing text-sm leading-none shrink-0">⠿</span>
      <button type="button" onClick={onToggleVisible} title={block.isVisible ? "Hide section" : "Show section"}
        className={`w-6 h-6 flex items-center justify-center rounded-tight transition shrink-0 ${block.isVisible ? "text-accent hover:text-accent/70" : "text-gray-300 hover:text-gray-500"}`}>
        {block.isVisible ? <EyeVisible /> : <EyeHidden />}
      </button>
      <span className={`font-ui text-sm font-normal flex-1 min-w-0 truncate ${block.isVisible ? "text-gray-900" : "text-gray-400"}`}>{block.section}</span>
      <span className="font-ui text-xs bg-sunken rounded-mark px-2 py-0.5 text-brand shrink-0">{block.type}</span>
      <Button variant="secondary" size="sm" onClick={onEdit}>Edit</Button>
      <button type="button" onClick={onDelete} title="Delete section"
        className="w-7 h-7 flex items-center justify-center rounded-tight text-gray-300 hover:text-danger hover:bg-danger/5 transition shrink-0">
        <TrashIcon />
      </button>
    </div>
  );
}

export default function WebsitePage() {
  const [selectedPage, setSelectedPage]     = useState(PAGES[0].key);
  const [blocks, setBlocks]                 = useState<ContentBlock[]>([]);
  const [loading, setLoading]               = useState(false);
  const [error, setError]                   = useState("");
  const [editModal, setEditModal]           = useState(false);
  const [editingBlock, setEditingBlock]     = useState<ContentBlock | null>(null);
  const [form, setForm]                     = useState({ ...BLANK_EDIT_FORM });
  const [saving, setSaving]                 = useState(false);
  const [formError, setFormError]           = useState("");
  const [confirmDelete, setConfirmDelete]   = useState<ContentBlock | null>(null);
  const [published, setPublished]           = useState(false);
  const [pageCounts, setPageCounts]         = useState<Record<string, number>>({});
  const dragIndexRef                        = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex]   = useState<number | null>(null);

  function loadBlocks(pageKey: string) {
    setLoading(true); setError("");
    api.get<ContentBlock[]>(`/api/content-blocks?page=${pageKey}`)
      .then(data => { setBlocks(data); setPageCounts(c => ({ ...c, [pageKey]: data.length })); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadBlocks(selectedPage); }, [selectedPage]);

  function handlePublish() { setPublished(true); setTimeout(() => setPublished(false), 2500); }

  async function toggleVisible(block: ContentBlock) {
    const next = !block.isVisible;
    setBlocks(bs => bs.map(b => b.id === block.id ? { ...b, isVisible: next } : b));
    try { await api.put(`/api/content-blocks/${block.id}`, { isVisible: next }); }
    catch { setBlocks(bs => bs.map(b => b.id === block.id ? block : b)); }
  }

  function handleDragStart(index: number) { dragIndexRef.current = index; }
  function handleDragOver(e: React.DragEvent, index: number) { e.preventDefault(); setDragOverIndex(index); }
  function handleDragEnd() { dragIndexRef.current = null; setDragOverIndex(null); }

  async function handleDrop(dropIndex: number) {
    const dragIndex = dragIndexRef.current;
    dragIndexRef.current = null; setDragOverIndex(null);
    if (dragIndex === null || dragIndex === dropIndex) return;
    const reordered = [...blocks];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(dropIndex, 0, moved);
    const withOrder = reordered.map((b, i) => ({ ...b, order: i * 10 }));
    setBlocks(withOrder);
    try { await api.put("/api/content-blocks/reorder", withOrder.map(b => ({ id: b.id, order: b.order }))); }
    catch { loadBlocks(selectedPage); }
  }

  function openEdit(block: ContentBlock) {
    setForm({ section: block.section, type: block.type as SectionType, contentJson: block.contentJson });
    setEditingBlock(block); setFormError(""); setEditModal(true);
  }

  async function saveBlock() {
    if (!editingBlock) return;
    setSaving(true); setFormError("");
    try {
      await api.put(`/api/content-blocks/${editingBlock.id}`, { contentJson: form.contentJson, isVisible: editingBlock.isVisible });
      setEditModal(false); loadBlocks(selectedPage);
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Save failed"); }
    finally { setSaving(false); }
  }

  async function deleteBlock(block: ContentBlock) {
    try { await api.del(`/api/content-blocks/${block.id}`); setConfirmDelete(null); loadBlocks(selectedPage); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "Delete failed"); setConfirmDelete(null); }
  }

  const selectedPageLabel = PAGES.find(p => p.key === selectedPage)?.label ?? selectedPage;

  return (
    <div className="flex h-full" style={{ height: "calc(100vh - 72px)" }}>

      {/* Left panel */}
      <aside className="w-64 shrink-0 flex flex-col border-r border-black/5 bg-page overflow-hidden">
        <div className="px-5 pt-5 pb-4 flex items-center justify-between gap-2 border-b border-black/5">
          <h1 className="font-display text-lg font-normal text-gray-900">Website</h1>
          <button type="button" onClick={handlePublish}
            className={`font-ui text-xs font-normal px-3 py-1.5 rounded-pill transition shrink-0 ${
              published ? "bg-accent/15 text-accent" : "bg-ink text-white hover:opacity-90"
            }`}>
            {published ? "Published ✓" : "Publish changes"}
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto py-2">
          {PAGES.map(p => {
            const active = p.key === selectedPage;
            const count  = pageCounts[p.key];
            return (
              <button key={p.key} type="button" onClick={() => setSelectedPage(p.key)}
                className={`w-full flex items-center justify-between gap-2 pl-4 pr-3 py-2.5 text-left transition border-l-2 ${
                  active ? "bg-sunken/60 border-accent text-gray-900" : "border-transparent text-gray-600 hover:bg-sunken/40 hover:text-gray-900"
                }`}>
                <span className="font-ui text-sm font-normal truncate">{p.label}</span>
                {count !== undefined && (
                  <span className="font-ui text-[11px] font-normal bg-sunken rounded-mark px-1.5 py-0.5 text-olive-ui shrink-0">{count}</span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="px-5 py-4 border-t border-black/5">
          <a href={`/${selectedPage === "home" ? "" : selectedPage}`} target="_blank" rel="noopener noreferrer"
            className="font-ui flex items-center gap-1.5 text-xs text-olive-ui hover:text-accent transition">
            <ExternalLinkIcon />
            Preview page
          </a>
        </div>
      </aside>

      {/* Right panel */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto px-8 py-6">
        <h2 className="font-display font-normal text-xl text-gray-900 mb-6">{selectedPageLabel}</h2>
        {error && <div className="mb-4"><ErrorMsg message={error} /></div>}
        {loading ? <Spinner /> : blocks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center flex-1">
            <div className="w-12 h-12 rounded-card bg-sunken flex items-center justify-center mb-4">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-canvas-500">
                <rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/>
              </svg>
            </div>
            <p className="font-ui text-sm text-gray-400">No sections for this page</p>
          </div>
        ) : (
          <div className="space-y-2 mb-4">
            {blocks.map((block, index) => (
              <SectionRow key={block.id} block={block} isDragOver={dragOverIndex === index}
                onToggleVisible={() => toggleVisible(block)} onEdit={() => openEdit(block)}
                onDelete={() => setConfirmDelete(block)} onDragStart={() => handleDragStart(index)}
                onDragOver={e => handleDragOver(e, index)} onDrop={() => handleDrop(index)} onDragEnd={handleDragEnd} />
            ))}
          </div>
        )}
      </main>

      {editModal && editingBlock && (
        <Modal title={`Edit — ${editingBlock.section}`} onClose={() => setEditModal(false)}>
          <div className="space-y-4">
            <ContentFields page={editingBlock.page} section={editingBlock.section}
              value={form.contentJson} onChange={json => setForm(f => ({ ...f, contentJson: json }))} />
            {formError && <ErrorMsg message={formError} />}
            <div className="flex justify-end gap-3 pt-1">
              <Button variant="secondary" onClick={() => setEditModal(false)}>Cancel</Button>
              <button type="button" disabled={saving} onClick={saveBlock}
                className="font-ui text-sm font-normal px-5 py-2 bg-ink text-white rounded-pill hover:opacity-90 transition disabled:opacity-50">
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <ConfirmDialog message={`Delete section "${confirmDelete.section}"? This cannot be undone.`}
          onConfirm={() => deleteBlock(confirmDelete)} onCancel={() => setConfirmDelete(null)} />
      )}
    </div>
  );
}
