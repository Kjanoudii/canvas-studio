"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import {
  Button, Modal, Field,
  inputCls, textareaCls, Spinner, EmptyState, ErrorMsg, ConfirmDialog,
  Table, Td,
} from "@/components/admin/ui";
import { PhoneInput } from "@/components/PhoneInput";

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface Instructor {
  id: number;
  name: string;
  email: string;
  phone?: string;
  bio?: string;
  photoUrl?: string | null;
  commissionRate: number;
  isActive: boolean;
  workshopCount?: number;
}

// ─── Blank form ───────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BLANK: Record<string, any> = {
  name: "", email: "", phone: "", bio: "", commissionRate: 0, photoUrl: "",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("") || "?";
}

// ─── Photo Picker ─────────────────────────────────────────────────────────────

function PhotoPicker({ value, onChange, name }: {
  value: string;
  onChange: (url: string) => void;
  name: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError("");
    try {
      const result = await api.upload(files[0]);
      onChange(result.url);
    } catch {
      setError("Upload failed");
    } finally {
      setUploading(false);
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <input ref={ref} type="file" accept="image/*" className="sr-only" onChange={e => handleFile(e.target.files)} />
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="relative w-20 h-20 rounded-full bg-sunken overflow-hidden group hover:opacity-90 transition shrink-0"
      >
        {value
          ? <img src={value} alt={name} className="w-full h-full object-cover" />
          : <span className="font-ui text-xl font-normal text-brand select-none">{initials(name) || "?"}</span>
        }
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
          {uploading
            ? <svg className="animate-spin w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" strokeOpacity="0.3"/><path d="M12 2a10 10 0 010 20"/></svg>
            : <svg width="18" height="18" fill="none" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16"><path d="M8 2v8M5 5l3-3 3 3"/><path d="M2 12h12"/></svg>
          }
        </div>
      </button>
      <p className="font-ui text-xs text-olive-ui">{value ? "Click to change photo" : "Click to add photo"}</p>
      {value && (
        <button type="button" onClick={() => onChange("")} className="font-ui text-xs text-danger hover:underline">
          Remove photo
        </button>
      )}
      {error && <p className="font-ui text-xs text-danger">{error}</p>}
    </div>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function InstructorAvatar({ name, photoUrl }: { name: string; photoUrl?: string | null }) {
  return (
    <div className="w-9 h-9 rounded-full bg-sunken flex items-center justify-center shrink-0 overflow-hidden">
      {photoUrl
        ? <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
        : <span className="font-ui text-sm font-normal text-brand select-none">{initials(name)}</span>
      }
    </div>
  );
}

// ─── More Menu ────────────────────────────────────────────────────────────────

function MoreMenu({ isActive, onEdit, onToggle, onDelete }: {
  isActive: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function outside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        title="More options"
        className="font-ui w-7 h-7 rounded-tight flex items-center justify-center hover:bg-sunken text-gray-400 hover:text-gray-700 transition text-sm font-normal tracking-widest"
      >
        ···
      </button>
      {open && (
        <div className="absolute right-0 bottom-full mb-1 w-44 bg-white border border-black/5 rounded-inner shadow-lg py-1 z-30">
          <button
            type="button"
            onClick={() => { onEdit(); setOpen(false); }}
            className="font-ui flex items-center gap-2 w-full px-3 py-2 text-xs text-left text-gray-700 hover:bg-sunken/60 transition"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11.5 2.5a1.414 1.414 0 0 1 2 2L5 13H3v-2L11.5 2.5z"/>
            </svg>
            Edit
          </button>
          <button
            type="button"
            onClick={() => { onToggle(); setOpen(false); }}
            className="font-ui flex items-center gap-2 w-full px-3 py-2 text-xs text-left text-gray-700 hover:bg-sunken/60 transition"
          >
            {isActive ? (
              <>
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="8" cy="8" r="6"/><path d="M5 8l2 2 4-4"/>
                </svg>
                Deactivate
              </>
            ) : (
              <>
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#3F6764" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="8" cy="8" r="6"/><path d="M5 8l2 2 4-4"/>
                </svg>
                Activate
              </>
            )}
          </button>
          <div className="my-1 border-t border-black/5" />
          <button
            type="button"
            onClick={() => { onDelete(); setOpen(false); }}
            className="font-ui flex items-center gap-2 w-full px-3 py-2 text-xs text-left text-danger hover:bg-danger/5 transition"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 4h12M5 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1M13 4l-1 9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1L3 4"/>
            </svg>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Table Row ────────────────────────────────────────────────────────────────

function InstructorRow({ instructor, onEdit, onToggle, onDelete }: {
  instructor: Instructor;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <tr>
      {/* Avatar + Name */}
      <Td>
        <div className="flex items-center gap-3">
          <InstructorAvatar name={instructor.name} photoUrl={instructor.photoUrl} />
          <div className="min-w-0">
            <p className="font-ui font-normal text-gray-900 text-sm truncate">{instructor.name}</p>
          </div>
        </div>
      </Td>

      {/* Email */}
      <Td>
        <span className="font-ui text-sm text-gray-600">{instructor.email}</span>
      </Td>

      {/* Workshops count */}
      <Td>
        <span className="font-ui text-xs bg-sunken rounded-pill px-2.5 py-1 text-gray-700">
          {instructor.workshopCount ?? 0}
        </span>
      </Td>

      {/* Commission rate */}
      <Td>
        <span className="font-ui text-sm text-gray-700">
          {instructor.commissionRate > 0 ? `${instructor.commissionRate}%` : "—"}
        </span>
      </Td>

      {/* Status */}
      <Td>
        <span className={`font-ui text-xs font-normal px-2.5 py-0.5 rounded-pill ${
          instructor.isActive
            ? "bg-info/10 text-info"
            : "bg-sunken text-olive-ui"
        }`}>
          {instructor.isActive ? "Active" : "Inactive"}
        </span>
      </Td>

      {/* Actions */}
      <Td>
        <div className="flex items-center gap-1.5">
          <Button variant="secondary" size="sm" onClick={onEdit}>Edit</Button>
          <MoreMenu
            isActive={instructor.isActive}
            onEdit={onEdit}
            onToggle={onToggle}
            onDelete={onDelete}
          />
        </div>
      </Td>
    </tr>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function InstructorsPage() {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [modal, setModal]             = useState<"create" | "edit" | null>(null);
  const [selected, setSelected]       = useState<Instructor | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [form, setForm]               = useState<Record<string, any>>({ ...BLANK });
  const [saving, setSaving]           = useState(false);
  const [formError, setFormError]     = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Instructor | null>(null);

  function load() {
    setLoading(true);
    api.get<Instructor[]>("/api/instructors")
      .then(setInstructors)
      // If the backend endpoint doesn't exist yet, fall back to an empty list
      .catch(() => setInstructors([]))
      .finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  // ── Derived list ─────────────────────────────────────────────────────────
  const visible = instructors.filter(ins => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      ins.name.toLowerCase().includes(q) ||
      ins.email.toLowerCase().includes(q)
    );
  });

  // ── Open helpers ─────────────────────────────────────────────────────────
  function openCreate() {
    setForm({ ...BLANK }); setSelected(null); setFormError(""); setModal("create");
  }
  function openEdit(ins: Instructor) {
    setForm({
      name: ins.name,
      email: ins.email, phone: ins.phone ?? "",
      bio: ins.bio ?? "", commissionRate: ins.commissionRate,
      photoUrl: ins.photoUrl ?? "",
    });
    setSelected(ins); setFormError(""); setModal("edit");
  }

  function fieldChange(k: string, v: unknown) {
    setForm(f => ({ ...f, [k]: v }));
  }

  async function save() {
    setSaving(true); setFormError("");
    const payload = {
      name: form.name,
      email: form.email,
      phone: form.phone || null,
      bio: form.bio || null,
      photoUrl: form.photoUrl || null,
      commissionRate: Number(form.commissionRate),
    };
    try {
      if (selected) {
        await api.put(`/api/instructors/${selected.id}`, payload);
      } else {
        await api.post("/api/instructors", payload);
      }
      setModal(null); load();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "Save failed");
    } finally { setSaving(false); }
  }

  async function toggleActive(ins: Instructor) {
    try {
      await api.put(`/api/instructors/${ins.id}`, {
        name: ins.name,
        email: ins.email, phone: ins.phone ?? null,
        bio: ins.bio ?? null, photoUrl: ins.photoUrl ?? null,
        commissionRate: ins.commissionRate,
        isActive: !ins.isActive,
      });
      load();
    } catch { /* silent */ }
  }

  async function deleteInstructor(ins: Instructor) {
    try {
      await api.del(`/api/instructors/${ins.id}`);
    } catch { /* silent */ }
    setConfirmDelete(null); load();
  }

  if (loading) return <Spinner />;

  return (
    <div>
      {/* ── Topbar ──────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-normal text-gray-900">Instructors</h1>
          <p className="font-ui text-sm text-gray-400 mt-0.5">
            Manage workshop instructors and their assignments.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="font-ui mt-1 px-4 py-2 text-sm font-normal bg-ink text-white rounded-pill transition hover:opacity-90 shrink-0"
        >
          + Add instructor
        </button>
      </div>

      {/* ── Search bar ───────────────────────────────────────────────────────── */}
      <div className="mb-5">
        <div className="relative max-w-xs">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" strokeWidth="2"/>
            <path d="m21 21-4.35-4.35" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <input
            type="search"
            placeholder="Search instructors…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="font-ui w-full bg-sunken rounded-tight pl-8 pr-3 py-1.5 text-sm text-gray-900 placeholder-gray-400 border-0 focus:outline-none focus:ring-2 focus:ring-accent/40 transition"
          />
        </div>
      </div>

      {/* ── Table ────────────────────────────────────────────────────────────── */}
      {visible.length === 0 ? (
        <EmptyState message={search ? "No instructors match your search." : "No instructors yet — add one to get started."} />
      ) : (
        <Table headers={["Instructor", "Email", "Workshops", "Commission", "Status", "Actions"]}>
          {visible.map(ins => (
            <InstructorRow
              key={ins.id}
              instructor={ins}
              onEdit={() => openEdit(ins)}
              onToggle={() => toggleActive(ins)}
              onDelete={() => setConfirmDelete(ins)}
            />
          ))}
        </Table>
      )}

      {/* ── Create / Edit modal ──────────────────────────────────────────────── */}
      {(modal === "create" || modal === "edit") && (
        <Modal title={selected ? "Edit Instructor" : "Add Instructor"} onClose={() => setModal(null)}>
          <div className="space-y-4">

            {/* Photo upload */}
            <PhotoPicker
              value={form.photoUrl}
              onChange={url => fieldChange("photoUrl", url)}
              name={form.name}
            />

            <Field label="Name">
              <input
                className={inputCls}
                placeholder="e.g. Sarah Mansouri"
                value={form.name}
                onChange={e => fieldChange("name", e.target.value)}
              />
            </Field>

            <Field label="Email">
              <input
                type="email"
                className={inputCls}
                placeholder="instructor@example.com"
                value={form.email}
                onChange={e => fieldChange("email", e.target.value)}
              />
            </Field>
            <Field label="Phone (optional)">
              <PhoneInput label="" value={form.phone} onChange={v => fieldChange("phone", v)} />
            </Field>
            <Field label="Bio (optional)">
              <textarea
                rows={3}
                className={textareaCls}
                placeholder="A short introduction…"
                value={form.bio}
                onChange={e => fieldChange("bio", e.target.value)}
              />
            </Field>
            <Field label="Commission Rate (%)">
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                className={inputCls}
                value={form.commissionRate}
                onChange={e => fieldChange("commissionRate", e.target.value)}
              />
            </Field>

            {formError && <ErrorMsg message={formError} />}

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button disabled={saving} onClick={save}>
                {saving ? "Saving…" : selected ? "Save Changes" : "Add Instructor"}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Confirm delete ───────────────────────────────────────────────────── */}
      {confirmDelete && (
        <ConfirmDialog
          message={`Delete "${confirmDelete.name}"? This cannot be undone.`}
          onConfirm={() => deleteInstructor(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
