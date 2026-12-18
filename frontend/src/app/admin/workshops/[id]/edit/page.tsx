"use client";
import { RefObject, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import ImageCropModal from "@/components/admin/ImageCropModal";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Workshop {
  id: number;
  title: string;
  description: string;
  price: number; durationMinutes: number;
  instructorId: number | null;
  instructorName: string;
  location: string;
  ageMin?: number | null; ageMax?: number | null;
  skillLevel: string;
  materialsIncluded: string;
  requirements?: string;
  category: string;
  imageUrls: string[];
  isActive: boolean;
  seatsPerSession?: number | null;
  hasArtCollection?: boolean;
  artCollectionDelayDays?: number | null;
  createdAt: string;
}

interface Instructor {
  id: number;
  name: string;
  photoUrl?: string | null;
  commissionRate: number;
}

type EditorTab = "details" | "sessions" | "pricing" | "media" | "seo";
type SkillLevel = "AllLevels" | "Beginner" | "Intermediate" | "Advanced";

const SKILL_LEVELS: SkillLevel[] = ["AllLevels", "Beginner", "Intermediate", "Advanced"];
const SKILL_LABELS: Record<SkillLevel, string> = {
  AllLevels:    "All levels",
  Beginner:     "Beginner",
  Intermediate: "Intermediate",
  Advanced:     "Advanced",
};

const RESCHEDULE_OPTS = [
  { label: "Up to 24 hours before",  value: "24"  },
  { label: "Up to 48 hours before",  value: "48"  },
  { label: "Up to 72 hours before",  value: "72"  },
  { label: "Up to 1 week before",    value: "168" },
];

const REFUND_OPTS = [
  { label: "Non-refundable (studio default)", value: "non-refundable" },
  { label: "Full refund within 48 h",         value: "48h-refund"    },
  { label: "Full refund within 7 days",        value: "7d-refund"     },
  { label: "No refunds",                       value: "no-refunds"    },
];

const LOCATIONS  = ["Main studio", "Studio A", "Studio B", "Garden", "Online", "Other"];
const CATEGORIES = ["Ceramics", "Painting", "Jewellery Making", "Calligraphy", "Photography", "Other"];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseMaterials(raw: string): string[] {
  return raw.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
}
function joinMaterials(items: string[]): string {
  return items.join("\n");
}

// ─── Small components ─────────────────────────────────────────────────────────

const inputCls  = "w-full bg-[#E9E2D4] rounded-inner px-3.5 py-3 font-ui text-sm text-[#1B1915] outline-none focus:ring-2 focus:ring-[#B45E3D]/40 transition";

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-card shadow-[0px_8px_20px_-6px_rgba(27,25,21,0.05),0px_1px_2px_0px_rgba(27,25,21,0.04)] p-6 ${className}`}>
      {children}
    </div>
  );
}

function CardHead({ title, subtitle, actions }: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 items-start mb-4">
      <div className="flex-1 min-w-0">
        <p className="font-display font-normal text-[18px] text-[#1B1915] tracking-[-0.27px] leading-[1.26]">{title}</p>
        {subtitle && <p className="font-ui text-[13px] text-[#6E675C] mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-10 rounded-pill transition-colors duration-150 shrink-0 ${
        on ? "bg-[#1B1915]" : "bg-[#D5CDB8]"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
          on ? "translate-x-[18px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function ToggleRow({
  label,
  sublabel,
  on,
  onChange,
  divider = true,
}: {
  label: string;
  sublabel?: string;
  on: boolean;
  onChange: (v: boolean) => void;
  divider?: boolean;
}) {
  return (
    <>
      <div className="flex gap-3 items-center">
        <div className="flex-1 min-w-0">
          <p className="font-ui font-normal text-sm text-[#1B1915]">{label}</p>
          {sublabel && <p className="font-ui text-[12px] text-[#6E675C] mt-0.5">{sublabel}</p>}
        </div>
        <Toggle on={on} onChange={onChange} />
      </div>
      {divider && <div className="h-px bg-[#E0D8C8]" />}
    </>
  );
}

function SkillChip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`font-ui inline-flex items-center gap-1.5 px-3.5 py-2 rounded-pill text-[13px] font-normal transition ${
        selected
          ? "bg-[#1B1915] text-[#F7F3EA]"
          : "bg-[#E9E2D4] text-[#6E675C] hover:bg-[#DDD6C4]"
      }`}
    >
      {selected && (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 7l3 3 6-6" />
        </svg>
      )}
      {label}
    </button>
  );
}

function ChipTag({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="font-ui inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#E9E2D4] text-[#6E675C] text-[13px] font-normal rounded-pill">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="text-[#9B9573] hover:text-[#1B1915] transition leading-none"
        aria-label={`Remove ${label}`}
      >
        ×
      </button>
    </span>
  );
}

function AddItemInput({ items, onChange, placeholder = "Type and press Enter…", inputRef }: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const [draft, setDraft] = useState("");
  function add() {
    const t = draft.trim();
    if (t && !items.includes(t)) onChange([...items, t]);
    setDraft("");
  }
  return (
    <input
      ref={inputRef}
      type="text"
      value={draft}
      onChange={e => setDraft(e.target.value)}
      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
      placeholder={placeholder}
      className={inputCls}
    />
  );
}

function SelectWithChev({ value, onChange, options, placeholder }: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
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
  const display = value || placeholder || "";
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`${inputCls} flex items-center justify-between text-left`}
      >
        <span className={value ? "text-[#1B1915]" : "text-[#9B9573]"}>{display}</span>
        <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16" className="shrink-0 ml-2 text-[#6E675C]">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-black/5 rounded-inner shadow-lg py-1 z-50 max-h-56 overflow-y-auto">
          {placeholder && (
            <button
              type="button"
              onClick={() => { onChange(""); setOpen(false); }}
              className="flex items-center w-full px-3.5 py-2.5 text-sm text-left text-[#9B9573] hover:bg-[#F2EDE3] transition font-ui"
            >
              {placeholder}
            </button>
          )}
          {options.map(o => (
            <button
              key={o}
              type="button"
              onClick={() => { onChange(o); setOpen(false); }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 text-sm text-left hover:bg-[#F2EDE3] transition font-ui ${
                o === value ? "text-[#1B1915]" : "text-[#6E675C]"
              }`}
            >
              {o}
              {o === value && (
                <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 14 14">
                  <path d="M2 7l3.5 3.5 6.5-6.5" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function GhostBtn({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-ui inline-flex items-center gap-2 px-4 py-2.5 text-sm font-normal text-[#1B1915] rounded-pill hover:bg-[#E9E2D4] transition"
    >
      {children}
    </button>
  );
}

function OutlineBtn({ children, onClick, href, disabled }: { children: React.ReactNode; onClick?: () => void; href?: string; disabled?: boolean }) {
  const cls = "font-ui inline-flex items-center gap-2 px-4 py-2.5 text-sm font-normal text-[#1B1915] rounded-pill border border-[#E0D8C8] bg-white hover:bg-[#F9F5EE] transition disabled:opacity-50";
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return <button type="button" onClick={onClick} disabled={disabled} className={cls}>{children}</button>;
}

function DarkBtn({ children, onClick, disabled }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="font-ui inline-flex items-center gap-2 px-4 py-2.5 text-sm font-normal text-[#F7F3EA] bg-[#1B1915] rounded-pill hover:opacity-90 transition disabled:opacity-50"
    >
      {children}
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function WorkshopEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const isNew  = params.id === "new";

  // ── Core state ────────────────────────────────────────────────────────────
  const [loading,   setLoading]   = useState(!isNew);
  const [loadError, setLoadError] = useState("");
  const [saving,    setSaving]    = useState(false);
  const [saved,     setSaved]     = useState(false);
  const [saveError, setSaveError] = useState("");

  // ── Tab ───────────────────────────────────────────────────────────────────
  const [activeTab,     setActiveTab]     = useState<EditorTab>("details");
  const [sessionCount,  setSessionCount]  = useState<number>(0);

  // ── Basics ────────────────────────────────────────────────────────────────
  const [title,         setTitle]         = useState("");
  const [desc,          setDesc]          = useState("");
  const [category,      setCategory]      = useState("");
  const [location,      setLocation]      = useState("");
  const [durationMins,  setDurationMins]  = useState("120");
  const [skillLevel,    setSkillLevel]    = useState<SkillLevel>("AllLevels");
  const [ageMin,        setAgeMin]        = useState("");
  const [ageMax,        setAgeMax]        = useState("");
  const [seats,         setSeats]         = useState("10");

  // ── Photos ────────────────────────────────────────────────────────────────
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cropModal, setCropModal] = useState<{ file: File; resolve: (f: File) => void; reject: () => void } | null>(null);

  function requestCrop(file: File): Promise<File> {
    return new Promise((resolve, reject) => setCropModal({ file, resolve, reject }));
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError("");
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        let toUpload: File;
        try { toUpload = await requestCrop(file); } catch { continue; }
        const result = await api.upload(toUpload);
        urls.push(result.url);
      }
      if (urls.length) setImageUrls(prev => [...prev, ...urls]);
    } catch (e: unknown) {
      setUploadError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const materialsInputRef = useRef<HTMLInputElement>(null);

  // ── What's included ───────────────────────────────────────────────────────
  const [materials,     setMaterials]     = useState<string[]>([]);
  const [requirements,  setRequirements]  = useState("");

  // ── Visibility (right sidebar) ────────────────────────────────────────────
  const [isActive,      setIsActive]      = useState(false);
  const [featured,      setFeatured]      = useState(false);
  const [membersOnly,   setMembersOnly]   = useState(false);

  // ── Price ─────────────────────────────────────────────────────────────────
  const [price,              setPrice]              = useState("0.000");
  const [acceptDiscountCodes, setAcceptDiscountCodes] = useState(true);
  const [acceptGiftCards,     setAcceptGiftCards]     = useState(true);

  // ── Instructor ────────────────────────────────────────────────────────────
  const [instructors,  setInstructors]  = useState<Instructor[]>([]);
  const [instructorId, setInstructorId] = useState<number | null>(null);

  // ── Booking rules ─────────────────────────────────────────────────────────
  const [waitlistWhenFull, setWaitlistWhenFull] = useState(true);
  const [rescheduleWindow, setRescheduleWindow] = useState("48");
  const [refundPolicy,     setRefundPolicy]     = useState("non-refundable");
  const [requireTAndC,     setRequireTAndC]     = useState(false);

  // ── Art collection ────────────────────────────────────────────────────────
  const [hasArtCollection,        setHasArtCollection]        = useState(false);
  const [artCollectionDelayDays,  setArtCollectionDelayDays]  = useState("");

  // ── Load ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    // Always load instructors
    api.get<Instructor[]>("/api/instructors")
      .then(list => setInstructors(list ?? []))
      .catch(() => {});

    if (isNew) return;
    setLoading(true);
    api.get<Workshop>(`/api/workshops/${params.id}`)
      .then(w => {
        setTitle(w.title ?? "");
        setDesc(w.description ?? "");
        setCategory(w.category ?? "");
        setLocation(w.location ?? "");
        setDurationMins(String(w.durationMinutes ?? 120));
        const sl = SKILL_LEVELS.includes(w.skillLevel as SkillLevel) ? (w.skillLevel as SkillLevel) : "AllLevels";
        setSkillLevel(sl);
        setAgeMin(w.ageMin != null ? String(w.ageMin) : "");
        setAgeMax(w.ageMax != null ? String(w.ageMax) : "");
        setSeats(w.seatsPerSession != null ? String(w.seatsPerSession) : "10");
        setImageUrls(w.imageUrls ?? []);
        setMaterials(parseMaterials(w.materialsIncluded ?? ""));
        setRequirements(w.requirements ?? "");
        setIsActive(w.isActive ?? false);
        setPrice(w.price?.toFixed(3) ?? "0.000");
        setInstructorId(w.instructorId ?? null);
        setHasArtCollection(w.hasArtCollection ?? false);
        setArtCollectionDelayDays(w.artCollectionDelayDays != null ? String(w.artCollectionDelayDays) : "");
      })
      .catch(e => setLoadError(e.message))
      .finally(() => setLoading(false));

    // Load session count
    api.get<{ total: number }>(`/api/workshops/${params.id}/sessions/count`)
      .then(r => setSessionCount(r.total ?? 0))
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  // ── Save ──────────────────────────────────────────────────────────────────
  async function handleSave() {
    setSaving(true); setSaveError(""); setSaved(false);
    const payload = {
      title,
      description: desc,
      price: parseFloat(price) || 0,
      durationMinutes: Number(durationMins) || 60,
      instructorId: instructorId ?? null,
      location,
      ageMin: ageMin ? Number(ageMin) : null,
      ageMax: ageMax ? Number(ageMax) : null,
      skillLevel,
      materialsIncluded: joinMaterials(materials),
      requirements: requirements || null,
      category,
      imageUrls,
      isActive,
      hasArtCollection,
      artCollectionDelayDays: hasArtCollection && artCollectionDelayDays ? Number(artCollectionDelayDays) : null,
    };
    try {
      if (isNew) {
        const created = await api.post<Workshop>("/api/workshops", payload);
        router.replace(`/admin/workshops/${created.id}/edit`);
      } else {
        await api.put<Workshop>(`/api/workshops/${params.id}`, payload);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  // ── Duplicate ─────────────────────────────────────────────────────────────
  async function handleDuplicate() {
    setSaving(true);
    try {
      const created = await api.post<Workshop>("/api/workshops", {
        title: `${title} (copy)`,
        description: desc,
        price: parseFloat(price) || 0,
        durationMinutes: Number(durationMins) || 60,
        instructorId: instructorId ?? null,
        location,
        category,
        skillLevel,
        imageUrls,
        isActive: false,
        materialsIncluded: joinMaterials(materials),
      });
      router.push(`/admin/workshops/${created.id}/edit`);
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : "Duplicate failed");
    } finally {
      setSaving(false);
    }
  }

  // ── Loading / error ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-[#1B1915]/20 border-t-[#1B1915] rounded-full animate-spin" />
      </div>
    );
  }
  if (loadError) {
    return <p className="p-8 font-ui text-sm text-[#B3261E]">{loadError}</p>;
  }

  const workshopTitle = title || (isNew ? "New workshop" : `Workshop #${params.id}`);

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <>
    {cropModal && (
      <ImageCropModal
        file={cropModal.file}
        onConfirm={f => { const r = cropModal.resolve; setCropModal(null); r(f); }}
        onCancel={() => { const r = cropModal.reject; setCropModal(null); r(); }}
      />
    )}
    <div className="min-h-full bg-[#F2EDE3]">

      {/* ── Topbar ───────────────────────────────────────────────────────── */}
      <div className="px-8 pt-5 pb-0">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 mb-1">
          <Link href="/admin/workshops" className="font-ui text-[13px] text-[#6E675C] hover:text-[#1B1915] transition">
            Experiences
          </Link>
          <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 10 10" className="text-[#9B9573]">
            <path d="M3 2l3 3-3 3" />
          </svg>
          <Link href="/admin/workshops" className="font-ui text-[13px] text-[#6E675C] hover:text-[#1B1915] transition">
            Workshops
          </Link>
          <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 10 10" className="text-[#9B9573]">
            <path d="M3 2l3 3-3 3" />
          </svg>
          <span className="font-ui text-[13px] text-[#6E675C]">{workshopTitle}</span>
        </div>

        {/* Title row + actions */}
        <div className="flex items-end gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-normal text-[32px] text-[#1B1915] tracking-[-0.8px] leading-[1.1] truncate">
              {workshopTitle}
            </h1>
          </div>
          <div className="flex items-center gap-2 pb-1 shrink-0">
            {/* Published badge */}
            <span className={`font-ui inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill text-[12px] font-normal ${
              isActive
                ? "bg-[#E6E5D6] text-[#5E5C3E]"
                : "bg-[#E9E2D4] text-[#6E675C]"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-[#5E5C3E]" : "bg-[#9B9573]"}`} />
              {isActive ? "Published" : "Draft"}
            </span>
            {!isNew && (
              <OutlineBtn href={`/workshops/${params.id}`}>
                <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16">
                  <path d="M6 2H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3" />
                  <path d="M9 2h5v5M14 2l-7 7" />
                </svg>
                Preview on site
              </OutlineBtn>
            )}
            {!isNew && (
              <GhostBtn onClick={handleDuplicate}>
                <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16">
                  <rect x="5" y="5" width="8" height="8" rx="1.5" />
                  <path d="M11 5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h2" />
                </svg>
                Duplicate
              </GhostBtn>
            )}
            <DarkBtn onClick={handleSave} disabled={saving}>
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16">
                <path d="M13 2H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h8l3-3V3a1 1 0 0 0-1-1z" />
                <path d="M5 2v4h6V2M9 9v4" />
              </svg>
              {saving ? "Saving…" : saved ? "Saved ✓" : "Save changes"}
            </DarkBtn>
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex gap-0.5 p-1 bg-[#E9E2D4] rounded-pill w-fit mt-6">
          {([
            { label: "Details",        value: "details"  },
            { label: `Sessions  ${sessionCount > 0 ? sessionCount : ""}`.trim(), value: "sessions" },
            { label: "Pricing & rules", value: "pricing" },
            { label: "Media",           value: "media"   },
            { label: "SEO",             value: "seo"     },
          ] as { label: string; value: EditorTab }[]).map(t => (
            <button
              key={t.value}
              type="button"
              onClick={() => {
                if (t.value === "sessions" && !isNew) {
                  router.push(`/admin/workshops/${params.id}/sessions`);
                } else {
                  setActiveTab(t.value);
                }
              }}
              className={`font-ui text-[13px] font-normal px-4 py-2 rounded-pill transition ${
                activeTab === t.value
                  ? "bg-white text-[#1B1915] shadow-[0px_8px_10px_rgba(27,25,21,0.05),0px_1px_1px_rgba(27,25,21,0.04)]"
                  : "text-[#6E675C] hover:text-[#1B1915]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab content ──────────────────────────────────────────────────── */}
      {saveError && (
        <div className="mx-8 mt-4 bg-[#B3261E]/10 text-[#B3261E] rounded-tight px-4 py-2.5 font-ui text-sm">
          {saveError}
        </div>
      )}

      {/* DETAILS TAB */}
      {activeTab === "details" && (
        <div className="flex gap-4 px-8 pt-6 pb-10 items-start">

          {/* ── Left column ── */}
          <div className="flex-1 min-w-0 flex flex-col gap-4">

            {/* Basics card */}
            <Card>
              <div className="flex gap-3 items-start mb-4">
                <div className="flex-1 min-w-0">
                  <p className="font-display font-normal text-[18px] text-[#1B1915] tracking-[-0.27px] leading-[1.26]">Basics</p>
                </div>
              </div>

              {/* Title */}
              <div className="mb-4">
                <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Title</label>
                <input
                  type="text"
                  className={inputCls}
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Workshop title"
                />
              </div>

              {/* Description */}
              <div className="mb-4">
                <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Description</label>
                <textarea
                  rows={4}
                  className={inputCls}
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                  placeholder="Describe what participants will experience…"
                />
              </div>

              {/* Category / Location / Duration */}
              <div className="flex gap-4 mb-4">
                <div className="flex-1 min-w-0">
                  <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Category</label>
                  <SelectWithChev
                    value={category}
                    onChange={setCategory}
                    options={CATEGORIES}
                    placeholder="Select category…"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Location</label>
                  <SelectWithChev
                    value={location}
                    onChange={setLocation}
                    options={LOCATIONS}
                    placeholder="Select location…"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Duration</label>
                  <SelectWithChev
                    value={durationMins}
                    onChange={setDurationMins}
                    options={["60", "90", "120", "150", "180", "240"]}
                  />
                </div>
              </div>

              {/* Skill level */}
              <div className="mb-4">
                <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Skill level</label>
                <div className="flex gap-2 flex-wrap">
                  {SKILL_LEVELS.map(sl => (
                    <SkillChip
                      key={sl}
                      label={SKILL_LABELS[sl]}
                      selected={skillLevel === sl}
                      onClick={() => setSkillLevel(sl)}
                    />
                  ))}
                </div>
              </div>

              {/* Age + Seats */}
              <div className="flex gap-4">
                <div className="flex-1 min-w-0">
                  <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Minimum age</label>
                  <input
                    type="number"
                    min="0"
                    className={inputCls}
                    value={ageMin}
                    onChange={e => setAgeMin(e.target.value)}
                    placeholder="e.g. 6"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Maximum age</label>
                  <input
                    type="number"
                    min="0"
                    className={inputCls}
                    value={ageMax}
                    onChange={e => setAgeMax(e.target.value)}
                    placeholder="No limit"
                  />
                  <p className="font-ui text-[12px] text-[#6E675C] mt-1.5">Leave empty for adults</p>
                </div>
                <div className="flex-1 min-w-0">
                  <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Seats per session</label>
                  <input
                    type="number"
                    min="1"
                    className={inputCls}
                    value={seats}
                    onChange={e => setSeats(e.target.value)}
                    placeholder="10"
                  />
                  <p className="font-ui text-[12px] text-[#6E675C] mt-1.5">Default, change per session</p>
                </div>
              </div>
            </Card>

            {/* Photos card */}
            <Card>
              <CardHead
                title="Photos"
                subtitle="First photo is the cover (16:7, e.g. 1600 × 700 px). Others: 4:3 (e.g. 1200 × 900 px). Drag to reorder."
                actions={
                  <OutlineBtn onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                    {uploading ? (
                      <svg className="animate-spin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" strokeOpacity="0.25"/><path d="M12 2a10 10 0 010 20" strokeOpacity="1"/>
                      </svg>
                    ) : (
                      <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16">
                        <path d="M8 2v8M5 5l3-3 3 3" />
                        <path d="M2 12h12" />
                      </svg>
                    )}
                    {uploading ? "Uploading…" : "Upload"}
                  </OutlineBtn>
                }
              />

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={e => handleFiles(e.target.files)}
              />

              {uploadError && (
                <p className="font-ui text-xs text-[#B3261E] mb-3">{uploadError}</p>
              )}

              {imageUrls.length === 0 ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-[#E0D8C8] rounded-inner p-8 text-center hover:border-[#B45E3D]/40 transition"
                >
                  <p className="font-ui text-[13px] text-[#9B9573]">No photos yet — click to upload</p>
                </button>
              ) : (
                <div className="flex gap-3">
                  {/* Cover (first image) */}
                  <div className="relative rounded-inner overflow-hidden shrink-0 w-[300px] aspect-[4/3]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageUrls[0]} alt="Cover" className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 font-ui text-[11px] font-normal bg-black/40 text-white px-2 py-0.5 rounded-mark">
                      Cover
                    </span>
                    <button
                      type="button"
                      onClick={() => setImageUrls(imageUrls.filter((_, idx) => idx !== 0))}
                      className="absolute top-2 right-2 w-5 h-5 rounded-full bg-black/50 text-white text-xs flex items-center justify-center hover:bg-black/70 transition"
                    >
                      ×
                    </button>
                  </div>
                  {/* Grid of remaining + add dropzone */}
                  <div className="grid grid-cols-2 gap-3 flex-1">
                    {imageUrls.slice(1, 5).map((url, i) => (
                      <div key={i} className="relative rounded-inner overflow-hidden aspect-[4/3]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setImageUrls(imageUrls.filter((_, idx) => idx !== i + 1))}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/50 text-white text-xs flex items-center justify-center hover:bg-black/70 transition"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {imageUrls.length < 5 && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-inner border-2 border-dashed border-[#E0D8C8] bg-[#F2EDE3] flex flex-col items-center justify-center gap-1.5 hover:border-[#B45E3D]/40 transition"
                        style={{aspectRatio: "4/3"}}
                      >
                        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 18 18" className="text-[#9B9573]">
                          <path d="M9 3v8M6 6l3-3 3 3" /><path d="M2 14h14" />
                        </svg>
                        <p className="font-ui text-[12px] text-[#6E675C]">Add photo</p>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </Card>

            {/* What's included card */}
            <Card>
              <CardHead
                title="What's included"
                actions={
                  <GhostBtn onClick={() => materialsInputRef.current?.focus()}>
                    <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16">
                      <path d="M8 2v12M2 8h12" />
                    </svg>
                    Add item
                  </GhostBtn>
                }
              />
              <div className="flex flex-wrap gap-2 mb-4 min-h-[2.5rem]">
                {materials.map(item => (
                  <ChipTag
                    key={item}
                    label={item}
                    onRemove={() => setMaterials(materials.filter(m => m !== item))}
                  />
                ))}
              </div>
              <AddItemInput
                items={materials}
                onChange={setMaterials}
                placeholder="e.g. Bisque piece of your choice — press Enter to add"
                inputRef={materialsInputRef}
              />

              <div className="mt-5">
                <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Requirements and notes</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={requirements}
                  onChange={e => setRequirements(e.target.value)}
                  placeholder="Any prerequisites, what to wear, what to bring…"
                />
              </div>
            </Card>
          </div>

          {/* ── Right sidebar (360px) ── */}
          <div className="w-[360px] shrink-0 flex flex-col gap-4">

            {/* Visibility */}
            <Card>
              <CardHead title="Visibility" />
              <div className="flex flex-col gap-3.5">
                <ToggleRow
                  label="Published"
                  sublabel="Bookable on the website"
                  on={isActive}
                  onChange={setIsActive}
                />
                <ToggleRow
                  label="Featured on homepage"
                  sublabel="Shows in Upcoming workshops"
                  on={featured}
                  onChange={setFeatured}
                />
                <ToggleRow
                  label="Members only"
                  sublabel="Hide from guests"
                  on={membersOnly}
                  onChange={setMembersOnly}
                  divider={false}
                />
              </div>
            </Card>

            {/* Price per seat */}
            <Card>
              <CardHead title="Price per seat" />
              <div className="relative mb-4">
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  className="w-full bg-[#E9E2D4] rounded-inner px-3.5 py-3 font-display font-normal text-2xl text-[#1B1915] outline-none focus:ring-2 focus:ring-[#B45E3D]/40 transition"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  placeholder="0.000"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-ui text-sm font-normal text-[#6E675C] pointer-events-none">
                  KWD
                </span>
              </div>
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex-1 font-ui font-normal text-sm text-[#1B1915]">Accept discount codes</div>
                  <Toggle on={acceptDiscountCodes} onChange={setAcceptDiscountCodes} />
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 font-ui font-normal text-sm text-[#1B1915]">Accept gift cards</div>
                  <Toggle on={acceptGiftCards} onChange={setAcceptGiftCards} />
                </div>
              </div>
            </Card>

            {/* Instructor */}
            <Card>
              <CardHead title="Instructor" />
              {instructors.length === 0 ? (
                <p className="font-ui text-sm text-[#9B9573]">No instructors yet — add one in Instructors.</p>
              ) : (
                <>
                  <div className="mb-3">
                    <SelectWithChev
                      value={instructors.find(i => i.id === instructorId)?.name ?? ""}
                      onChange={v => setInstructorId(v ? (instructors.find(i => i.name === v)?.id ?? null) : null)}
                      options={instructors.map(i => i.name)}
                      placeholder="No instructor"
                    />
                  </div>
                  {instructorId && (() => {
                    const instr = instructors.find(i => i.id === instructorId);
                    return instr ? (
                      <p className="font-ui text-[12px] text-[#6E675C]">
                        Commission: {instr.commissionRate}% — paid monthly from Reports
                      </p>
                    ) : null;
                  })()}
                </>
              )}
            </Card>

            {/* Booking rules */}
            <Card>
              <CardHead title="Booking rules" />
              <div className="flex flex-col gap-3.5">

                <ToggleRow
                  label="Waitlist when full"
                  sublabel="Auto-invite when a seat frees up"
                  on={waitlistWhenFull}
                  onChange={setWaitlistWhenFull}
                />

                <div>
                  <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Reschedule window</label>
                  <SelectWithChev
                    value={RESCHEDULE_OPTS.find(o => o.value === rescheduleWindow)?.label ?? ""}
                    onChange={v => setRescheduleWindow(RESCHEDULE_OPTS.find(o => o.label === v)?.value ?? v)}
                    options={RESCHEDULE_OPTS.map(o => o.label)}
                  />
                  <p className="font-ui text-[12px] text-[#6E675C] mt-1.5">Customers can reschedule once</p>
                </div>

                <div>
                  <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">Refund policy</label>
                  <SelectWithChev
                    value={REFUND_OPTS.find(o => o.value === refundPolicy)?.label ?? ""}
                    onChange={v => setRefundPolicy(REFUND_OPTS.find(o => o.label === v)?.value ?? v)}
                    options={REFUND_OPTS.map(o => o.label)}
                  />
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <span
                    onClick={() => setRequireTAndC(!requireTAndC)}
                    className={`w-5 h-5 rounded-mark flex items-center justify-center shrink-0 transition ${
                      requireTAndC ? "bg-[#1B1915]" : "border-2 border-[#D5CDB8] bg-white"
                    }`}
                  >
                    {requireTAndC && (
                      <svg width="11" height="11" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 12 12">
                        <path d="M2 6l3 3 5-5" />
                      </svg>
                    )}
                  </span>
                  <input type="checkbox" className="sr-only" checked={requireTAndC} onChange={() => setRequireTAndC(!requireTAndC)} />
                  <span className="font-ui text-[13px] font-normal text-[#1B1915]">Require T&C checkbox at checkout</span>
                </label>
              </div>
            </Card>

            <Card>
              <CardHead title="Art collection" />
              <div className="space-y-4">
                <ToggleRow
                  label="Has art collection"
                  sublabel="Artwork is prepared and collected after the session"
                  on={hasArtCollection}
                  onChange={setHasArtCollection}
                />
                {hasArtCollection && (
                  <div>
                    <label className="font-ui block text-sm font-normal text-[#1B1915] mb-2">
                      Collection available after session (days)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={artCollectionDelayDays}
                      onChange={e => setArtCollectionDelayDays(e.target.value)}
                      placeholder="e.g. 5"
                      className="w-full border border-[#D5CDB8] rounded-sm px-3 py-2 text-sm font-ui text-[#1B1915] outline-none focus:border-[#1B1915] transition-colors"
                    />
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* SESSIONS TAB — redirect handled in onClick above, this is a fallback */}
      {activeTab === "sessions" && !isNew && (
        <div className="px-8 pt-8 pb-10">
          <p className="font-ui text-sm text-[#6E675C]">
            Redirecting to sessions…{" "}
            <Link href={`/admin/workshops/${params.id}/sessions`} className="text-[#B45E3D] hover:underline">
              Click here if not redirected
            </Link>
          </p>
        </div>
      )}

      {/* PRICING & RULES TAB */}
      {activeTab === "pricing" && (
        <div className="px-8 pt-8 pb-10">
          <Card className="max-w-xl">
            <p className="font-ui text-sm text-[#6E675C]">Detailed pricing rules configuration coming soon.</p>
          </Card>
        </div>
      )}

      {/* MEDIA TAB */}
      {activeTab === "media" && (
        <div className="px-8 pt-8 pb-10">
          <Card className="max-w-xl">
            <p className="font-ui text-sm text-[#6E675C]">Full media library for this workshop coming soon.</p>
          </Card>
        </div>
      )}

      {/* SEO TAB */}
      {activeTab === "seo" && (
        <div className="px-8 pt-8 pb-10">
          <Card className="max-w-xl">
            <p className="font-ui text-sm text-[#6E675C]">SEO metadata editor coming soon.</p>
          </Card>
        </div>
      )}
    </div>
    </>
  );
}
