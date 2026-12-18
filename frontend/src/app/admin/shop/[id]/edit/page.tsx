"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";
import {
  Button, Field, Spinner, ErrorMsg,
  inputCls, selectCls, textareaCls,
} from "@/components/admin/ui";
import ImageCropModal from "@/components/admin/ImageCropModal";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SizeVariant {
  size: string;
  stock: number;
}

interface Product {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrls: string[];
  isActive: boolean;
  isStudioMaterial: boolean;
  createdAt: string;
  sizeVariants?: SizeVariant[];
  pickupReadyHours?: number;
}

interface Category {
  id: number;
  name: string;
  slug: string;
  isActive: boolean;
}

// Row type for the variants table (maps to SizeVariant on save)
interface VariantRow {
  _key: string; // local-only stable key for React
  name: string; // maps to SizeVariant.size
  sku: string;  // UI-only, not persisted to backend yet
  stock: number;
  priceOverride: string; // UI-only, not persisted to backend yet
}

function uid() {
  return Math.random().toString(36).slice(2);
}

function makeDefaultVariant(): VariantRow {
  return { _key: uid(), name: "One size", sku: "", stock: 0, priceOverride: "" };
}

function sizeVariantsToRows(variants: SizeVariant[]): VariantRow[] {
  return variants.map(sv => ({
    _key: uid(),
    name: sv.size,
    sku: "",
    stock: sv.stock,
    priceOverride: "",
  }));
}

function rowsToSizeVariants(rows: VariantRow[]): SizeVariant[] {
  return rows.map(r => ({ size: r.name, stock: r.stock }));
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-card border border-black/5 p-5 ${className}`}>
      {children}
    </div>
  );
}

function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-olive-ui mb-4">
      {children}
    </p>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-center justify-between cursor-pointer select-none">
      <span className="font-ui text-sm text-gray-700">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 items-center rounded-pill transition-colors focus:outline-none focus:ring-2 focus:ring-accent/40 ${
          checked ? "bg-accent" : "bg-gray-200"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </button>
    </label>
  );
}

function DropZone({
  url,
  onFile,
  uploading,
  done,
  className = "",
  children,
}: {
  url: string | null;
  onFile: (file: File) => void;
  uploading?: boolean;
  done?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  }

  return (
    <button
      type="button"
      className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-inner bg-sunken/40 transition focus:outline-none focus:ring-2 focus:ring-accent/40 overflow-hidden ${
        dragging ? "border-accent bg-accent/5" : "hover:border-accent/50 hover:bg-sunken"
      } ${className}`}
      onClick={() => ref.current?.click()}
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); }}
      />
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={mediaUrl(url) ?? url}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        children ?? (
          <>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9B9973" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span className="font-ui text-xs text-gray-400">
              {dragging ? "Drop image" : "Click or drag"}
            </span>
          </>
        )
      )}
      {/* Uploading overlay */}
      {uploading && (
        <div className="absolute inset-0 bg-white/80 flex flex-col items-center justify-center gap-1.5">
          <div className="w-5 h-5 border-2 rounded-full animate-spin border-accent border-t-transparent" />
          <span className="font-ui text-[11px] text-olive-ui">Uploading…</span>
        </div>
      )}
      {/* Done flash */}
      {done && !uploading && (
        <div className="absolute inset-0 bg-white/80 flex flex-col items-center justify-center gap-1 pointer-events-none">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#4A7C59" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 10l4.5 4.5L16 6" />
          </svg>
          <span className="font-ui text-[11px] font-normal text-brand">Done</span>
        </div>
      )}
    </button>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ProductEditorPage() {
  const params = useParams();
  const router = useRouter();
  const rawId = params?.id as string;
  const isNew = rawId === "new";
  const productId = isNew ? null : Number(rawId);

  // Server data
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [doneIdx,      setDoneIdx]      = useState<number | null>(null);
  const [cropModal, setCropModal]       = useState<{ file: File; resolve: (f: File) => void; reject: () => void } | null>(null);

  function requestCrop(file: File): Promise<File> {
    return new Promise((resolve, reject) => setCropModal({ file, resolve, reject }));
  }

  // ── Left column form state ────────────────────────────────────────────────

  // Media
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  // Description
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");

  // Variants
  const [variants, setVariants] = useState<VariantRow[]>([makeDefaultVariant()]);

  // Shipping (UI-only fields — not persisted to backend)
  const [availableDelivery, setAvailableDelivery] = useState(false);
  const [pickupLocation, setPickupLocation] = useState("");
  const [giftWrappable, setGiftWrappable] = useState(false);

  // ── Right column form state ───────────────────────────────────────────────

  // Status
  const [status, setStatus] = useState<"Published" | "Draft" | "Archived">("Draft");
  const [isStudioMaterial, setIsStudioMaterial] = useState(false);
  const [pickupReadyHours, setPickupReadyHours] = useState<24 | 48 | 72>(24);

  // Category & tags
  const [categoryId, setCategoryId] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  // Pricing
  const [price, setPrice] = useState("");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [memberPrice, setMemberPrice] = useState("");

  // SEO (UI-only fields — not persisted to backend)
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDesc, setMetaDesc] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  // ── Load categories + product ─────────────────────────────────────────────

  useEffect(() => {
    async function load() {
      try {
        const cats = await api.get<Category[]>("/api/categories/admin/all");
        setCategories(cats);

        if (!isNew && productId) {
          setLoading(true);
          const p = await api.get<Product>(`/api/products/${productId}`);
          populate(p);
        }
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function populate(p: Product) {
    setName(p.name);
    setDesc(p.description ?? "");
    setImageUrls(p.imageUrls ?? []);
    setCategoryId(String(p.categoryId));
    setPrice(String(p.price));
    setStatus(p.isActive ? "Published" : "Draft");
    setIsStudioMaterial(p.isStudioMaterial ?? false);
    const hrs = p.pickupReadyHours ?? 24;
    setPickupReadyHours(hrs === 48 ? 48 : hrs === 72 ? 72 : 24);
    setSlug(slugify(p.name));
    setSlugManuallyEdited(false);

    if (p.sizeVariants && p.sizeVariants.length > 0) {
      setVariants(sizeVariantsToRows(p.sizeVariants));
    } else {
      setVariants([{ _key: uid(), name: "One size", sku: "", stock: p.stock, priceOverride: "" }]);
    }
  }

  // Auto-update slug from name unless manually edited
  useEffect(() => {
    if (!slugManuallyEdited) setSlug(slugify(name));
  }, [name, slugManuallyEdited]);

  // ── Upload helper ─────────────────────────────────────────────────────────

  async function uploadImage(file: File, idx: number) {
    let toUpload: File;
    try { toUpload = await requestCrop(file); } catch { return; }
    setUploadingIdx(idx);
    setDoneIdx(null);
    try {
      const { url } = await api.upload(toUpload);
      setImageUrls(prev => {
        const next = [...prev];
        next[idx] = url;
        return next;
      });
      setDoneIdx(idx);
      setTimeout(() => setDoneIdx(null), 2000);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploadingIdx(null);
    }
  }

  // ── Tags ──────────────────────────────────────────────────────────────────

  function handleTagKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      const val = tagInput.trim();
      if (val && !tags.includes(val)) setTags(t => [...t, val]);
      setTagInput("");
    }
    if (e.key === "Backspace" && !tagInput && tags.length) {
      setTags(t => t.slice(0, -1));
    }
  }

  // ── Variant helpers ───────────────────────────────────────────────────────

  function addVariant() {
    setVariants(v => [...v, { _key: uid(), name: "", sku: "", stock: 0, priceOverride: "" }]);
  }

  function removeVariant(key: string) {
    setVariants(v => v.filter(r => r._key !== key));
  }

  function updateVariant(key: string, patch: Partial<VariantRow>) {
    setVariants(v => v.map(r => (r._key === key ? { ...r, ...patch } : r)));
  }

  // ── Save ──────────────────────────────────────────────────────────────────

  async function handleSave() {
    setSaving(true);
    setSaveError("");

    // Determine flat stock vs sized
    const hasSizes = variants.length > 1 || (variants.length === 1 && variants[0].name !== "One size");
    const sizeVariants = hasSizes ? rowsToSizeVariants(variants) : null;
    const flatStock = hasSizes
      ? variants.reduce((s, r) => s + r.stock, 0)
      : variants[0]?.stock ?? 0;

    const payload = {
      categoryId: Number(categoryId),
      name,
      description: desc,
      price: Number(price),
      stock: flatStock,
      imageUrls: imageUrls.filter(Boolean),
      sizeVariants,
      isStudioMaterial,
      pickupReadyHours,
      ...(isNew ? {} : { isActive: status === "Published" }),
    };

    try {
      if (isNew) {
        const created = await api.post<Product>("/api/products", payload);
        router.push(`/admin/shop/${created.id}/edit`);
      } else {
        await api.put<Product>(`/api/products/${productId}`, payload);
      }
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  const productName = name || (isNew ? "New Product" : `Product #${productId}`);

  if (loading) return <Spinner />;
  if (loadError) return <ErrorMsg message={loadError} />;

  return (
    <>
    {cropModal && (
      <ImageCropModal
        file={cropModal.file}
        onConfirm={f => { const r = cropModal.resolve; setCropModal(null); r(f); }}
        onCancel={() => { const r = cropModal.reject; setCropModal(null); r(); }}
      />
    )}
    <div className="max-w-[1200px]">
      {/* Topbar */}
      <div className="flex items-center justify-between mb-7 gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/admin/shop"
            className="font-ui text-sm text-gray-400 hover:text-gray-700 transition flex items-center gap-1 shrink-0"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 3L5 8l5 5" />
            </svg>
            Shop / Products
          </Link>
          <span className="text-gray-200 select-none">/</span>
          <span className="font-display font-normal text-gray-900 text-sm truncate">
            {productName}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isNew && slug && (
            <Link
              href={`/shop/${slug}`}
              target="_blank"
              className="font-ui px-4 py-2 text-sm font-normal rounded-pill border border-gray-200 text-gray-700 hover:bg-gray-50 transition"
            >
              View in shop
            </Link>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="font-ui px-5 py-2 text-sm font-normal bg-ink text-white rounded-pill transition hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {saveError && <div className="mb-5"><ErrorMsg message={saveError} /></div>}

      {/* Two-column layout */}
      <div className="flex gap-6 items-start">
        {/* ── Left column ──────────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col gap-5 min-w-0">
          {/* Card: Media */}
          <Card>
            <CardTitle>Media</CardTitle>
            <p className="font-ui text-xs text-olive-ui/70 mb-3">Recommended: 1:1 square (e.g. 1000 × 1000 px) — products display as squares in the shop</p>

            {/* Main dropzone */}
            <DropZone
              url={imageUrls[0] ?? null}
              onFile={f => uploadImage(f, 0)}
              uploading={uploadingIdx === 0}
              done={doneIdx === 0}
              className="w-full aspect-video mb-3"
            />

            {/* Gallery row */}
            <div className="flex gap-2">
              {[1, 2, 3, 4].map(idx => (
                <DropZone
                  key={idx}
                  url={imageUrls[idx] ?? null}
                  onFile={f => uploadImage(f, idx)}
                  uploading={uploadingIdx === idx}
                  done={doneIdx === idx}
                  className="w-20 h-20 shrink-0"
                >
                  {!imageUrls[idx] && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9B9973" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  )}
                </DropZone>
              ))}
            </div>
          </Card>

          {/* Card: Description */}
          <Card>
            <CardTitle>Description</CardTitle>

            <div className="flex flex-col gap-3">
              <Field label="Name">
                <input
                  className={inputCls}
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Product name"
                />
              </Field>
              <Field label="Description">
                <textarea
                  className={textareaCls}
                  rows={5}
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                  placeholder="Describe this product…"
                />
              </Field>
            </div>
          </Card>

          {/* Card: Variants */}
          <Card>
            <CardTitle>Variants / Sizes</CardTitle>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-black/5">
                    {["Variant name", "SKU", "Stock", "Price override", ""].map(h => (
                      <th
                        key={h}
                        className="pb-2 text-left font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-brand pr-3 last:pr-0"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {variants.map(row => (
                    <tr key={row._key}>
                      <td className="py-2.5 pr-3">
                        <input
                          className={inputCls + " py-1.5"}
                          value={row.name}
                          onChange={e => updateVariant(row._key, { name: e.target.value })}
                          placeholder="e.g. S, M, L"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          className={inputCls + " py-1.5"}
                          value={row.sku}
                          onChange={e => updateVariant(row._key, { sku: e.target.value })}
                          placeholder="SKU-001"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={0}
                          className={inputCls + " py-1.5 w-24"}
                          value={row.stock}
                          onChange={e => updateVariant(row._key, { stock: Number(e.target.value) })}
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          step="0.001"
                          min={0}
                          className={inputCls + " py-1.5 w-28"}
                          value={row.priceOverride}
                          onChange={e => updateVariant(row._key, { priceOverride: e.target.value })}
                          placeholder="—"
                        />
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => removeVariant(row._key)}
                          disabled={variants.length === 1}
                          className="font-ui w-7 h-7 rounded-tight flex items-center justify-center transition hover:bg-danger/10 text-gray-300 hover:text-danger disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 4h12M5 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1M13 4l-1 9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1L3 4" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={addVariant}
              className="mt-3 font-ui text-sm text-accent font-normal flex items-center gap-1.5 hover:opacity-80 transition"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="8" y1="2" x2="8" y2="14" /><line x1="2" y1="8" x2="14" y2="8" />
              </svg>
              Add variant
            </button>
          </Card>

          {/* Card: Shipping */}
          <Card>
            <CardTitle>Shipping</CardTitle>
            <div className="flex flex-col gap-4">
              <Toggle
                checked={availableDelivery}
                onChange={setAvailableDelivery}
                label="Available for delivery"
              />

              <Field label="Pickup location">
                <select
                  className={selectCls}
                  value={pickupLocation}
                  onChange={e => setPickupLocation(e.target.value)}
                >
                  <option value="">Select location…</option>
                  <option value="main-studio">Main Studio</option>
                  <option value="gallery">Gallery</option>
                </select>
              </Field>

              <Toggle
                checked={giftWrappable}
                onChange={setGiftWrappable}
                label="Gift wrappable"
              />
            </div>
          </Card>
        </div>

        {/* ── Right column ─────────────────────────────────────────────────── */}
        <div className="w-80 shrink-0 flex flex-col gap-4">
          {/* Card: Status */}
          <Card>
            <CardTitle>Status</CardTitle>
            <Field label="Visibility">
              <select
                className={selectCls}
                value={status}
                onChange={e => setStatus(e.target.value as "Published" | "Draft" | "Archived")}
              >
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
                <option value="Archived">Archived</option>
              </select>
            </Field>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className={`mt-4 w-full font-ui py-2 text-sm font-normal rounded-pill transition disabled:opacity-50 ${
                status === "Published"
                  ? "bg-accent text-white hover:opacity-90"
                  : "bg-sunken text-gray-700 hover:bg-gray-100"
              }`}
            >
              {saving
                ? "Saving…"
                : status === "Published"
                ? "Publish"
                : "Save as draft"}
            </button>
          </Card>

          {/* Card: Studio material */}
          <Card>
            <CardTitle>Inventory flags</CardTitle>
            <Toggle
              checked={isStudioMaterial}
              onChange={setIsStudioMaterial}
              label="Studio material"
            />
            <p className="font-ui text-xs text-olive-ui mt-1.5">Shows in Inventory → Studio materials filter</p>
          </Card>

          {/* Card: Category & Tags */}
          <Card>
            <CardTitle>Category &amp; Tags</CardTitle>
            <div className="flex flex-col gap-3">
              <Field label="Category">
                <select
                  className={selectCls}
                  value={categoryId}
                  onChange={e => setCategoryId(e.target.value)}
                >
                  <option value="">Select category…</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Tags">
                <div className="flex flex-wrap gap-1.5 bg-sunken rounded-tight px-3 py-2 min-h-[40px]">
                  {tags.map(tag => (
                    <span
                      key={tag}
                      className="font-ui inline-flex items-center gap-1 text-xs font-normal bg-white text-brand px-2 py-0.5 rounded-pill border border-black/5"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => setTags(t => t.filter(x => x !== tag))}
                        className="text-gray-300 hover:text-danger transition"
                      >
                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                          <path d="M1 1l10 10M11 1L1 11" />
                        </svg>
                      </button>
                    </span>
                  ))}
                  <input
                    className="bg-transparent text-sm font-ui text-gray-900 placeholder-gray-400 focus:outline-none flex-1 min-w-[80px]"
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    placeholder={tags.length === 0 ? "Type + Enter to add…" : ""}
                  />
                </div>
              </Field>
            </div>
          </Card>

          {/* Card: Fulfillment */}
          <Card>
            <CardTitle>Fulfillment — Pickup</CardTitle>
            <div className="flex gap-2">
              {([24, 48, 72] as const).map(h => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setPickupReadyHours(h)}
                  className={`flex-1 font-ui py-2 text-sm font-normal rounded-tight border transition ${
                    pickupReadyHours === h
                      ? "bg-accent text-white border-accent"
                      : "border-black/10 text-gray-600 hover:border-accent/40"
                  }`}
                >
                  {h}h
                </button>
              ))}
            </div>
            <p className="font-ui text-xs text-olive-ui mt-2.5">Delivery is always 48h</p>
          </Card>

          {/* Card: Pricing */}
          <Card>
            <CardTitle>Pricing</CardTitle>
            <div className="flex flex-col gap-3">
              <Field label="Regular price (KWD)">
                <input
                  type="number"
                  step="0.001"
                  min={0}
                  className={inputCls}
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  placeholder="0.000"
                />
              </Field>

              <Field label="Compare-at price (KWD)">
                <input
                  type="number"
                  step="0.001"
                  min={0}
                  className={inputCls}
                  value={compareAtPrice}
                  onChange={e => setCompareAtPrice(e.target.value)}
                  placeholder="Optional — shows as struck-through"
                />
              </Field>

              <Field label="Member price (KWD)">
                <input
                  type="number"
                  step="0.001"
                  min={0}
                  className={inputCls}
                  value={memberPrice}
                  onChange={e => setMemberPrice(e.target.value)}
                  placeholder="Optional"
                />
              </Field>
            </div>
          </Card>

          {/* Card: SEO */}
          <Card>
            <CardTitle>SEO</CardTitle>
            <div className="flex flex-col gap-3">
              <Field label="Meta title">
                <div className="relative">
                  <input
                    className={inputCls + " pr-16"}
                    value={metaTitle}
                    onChange={e => setMetaTitle(e.target.value)}
                    maxLength={60}
                    placeholder="Page title for search engines"
                  />
                  <span
                    className={`absolute right-3 top-1/2 -translate-y-1/2 font-ui text-xs ${
                      metaTitle.length > 55 ? "text-warning" : "text-gray-400"
                    }`}
                  >
                    {metaTitle.length}/60
                  </span>
                </div>
              </Field>

              <Field label="Meta description">
                <div className="relative">
                  <textarea
                    className={textareaCls + " pr-16"}
                    rows={3}
                    value={metaDesc}
                    onChange={e => setMetaDesc(e.target.value)}
                    maxLength={160}
                    placeholder="Brief description shown in search results"
                  />
                  <span
                    className={`absolute right-3 bottom-2.5 font-ui text-xs ${
                      metaDesc.length > 150 ? "text-warning" : "text-gray-400"
                    }`}
                  >
                    {metaDesc.length}/160
                  </span>
                </div>
              </Field>

              <Field label="URL slug">
                <input
                  className={inputCls}
                  value={slug}
                  onChange={e => {
                    setSlug(e.target.value);
                    setSlugManuallyEdited(true);
                  }}
                  placeholder="auto-generated-from-name"
                />
              </Field>
            </div>
          </Card>
        </div>
      </div>
    </div>
    </>
  );
}
