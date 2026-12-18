"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Spinner, EmptyState, ErrorMsg } from "@/components/admin/ui";

interface Product {
  id: number; name: string; imageUrls: string[];
  stock: number; sku: string | null; location: string | null;
  reorderAt: number | null; incomingStock: number | null; incomingDate: string | null;
  isStudioMaterial: boolean; sizeVariants: { size: string; stock: number }[] | null;
}

type TabKey = "all" | "low" | "out" | "studio";

function getStatus(p: Product): "healthy" | "low" | "out" {
  if (p.stock === 0) return "out";
  if (p.reorderAt !== null && p.stock <= p.reorderAt) return "low";
  return "healthy";
}

function matchesTab(p: Product, tab: TabKey): boolean {
  if (tab === "all")    return true;
  if (tab === "low")    return getStatus(p) === "low";
  if (tab === "out")    return getStatus(p) === "out";
  if (tab === "studio") return p.isStudioMaterial;
  return true;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function StatusBadge({ status }: { status: "healthy" | "low" | "out" }) {
  if (status === "healthy")
    return <span className="font-ui inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill text-xs font-normal bg-brand/15 text-brand whitespace-nowrap"><span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />Healthy</span>;
  if (status === "low")
    return <span className="font-ui inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill text-xs font-normal bg-warning/15 text-warning whitespace-nowrap"><span className="w-1.5 h-1.5 rounded-full bg-warning shrink-0" />Low</span>;
  return <span className="font-ui inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill text-xs font-normal bg-danger/10 text-danger whitespace-nowrap"><span className="w-1.5 h-1.5 rounded-full bg-danger shrink-0" />Out</span>;
}

function StockStepper({ product, onUpdate }: { product: Product; onUpdate: (id: number, newStock: number) => void }) {
  const [val, setVal] = useState(product.stock);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setVal(product.stock); }, [product.stock]);

  async function adjust(delta: number) {
    const next = Math.max(0, val + delta);
    setVal(next); setSaving(true);
    try {
      await api.patch(`/api/products/${product.id}/stock`, next);
      onUpdate(product.id, next);
    } catch { setVal(val); }
    finally { setSaving(false); }
  }

  return (
    <div className={`font-ui inline-flex items-center gap-3 px-3 py-1.5 rounded-pill bg-sunken text-sm font-normal select-none ${saving ? "opacity-60" : ""}`}>
      <button type="button" onClick={() => adjust(-1)} className="text-olive-ui hover:text-ink transition-colors leading-none">−</button>
      <span className="text-ink min-w-[1.5rem] text-center">{val}</span>
      <button type="button" onClick={() => adjust(1)} className="text-olive-ui hover:text-ink transition-colors leading-none">+</button>
    </div>
  );
}

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [tab, setTab]           = useState<TabKey>("all");

  useEffect(() => {
    api.get("/api/products/admin/all")
      .then((data) => setProducts(data as Product[]))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  function handleUpdate(id: number, newStock: number) {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, stock: newStock } : p));
  }

  const counts = {
    all:    products.length,
    low:    products.filter(p => getStatus(p) === "low").length,
    out:    products.filter(p => getStatus(p) === "out").length,
    studio: products.filter(p => p.isStudioMaterial).length,
  };

  const TABS: { key: TabKey; label: string }[] = [
    { key: "all",    label: `All  ${counts.all}` },
    { key: "low",    label: `Low stock  ${counts.low}` },
    { key: "out",    label: `Out of stock  ${counts.out}` },
    { key: "studio", label: `Studio materials  ${counts.studio}` },
  ];

  const visible = products.filter(p => matchesTab(p, tab));

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-olive-ui font-ui mb-1">
            <Link href="/admin/products" className="hover:text-ink transition-colors">Products</Link>
            <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 5l5 5-5 5"/></svg>
            <span>Inventory</span>
          </div>
          <h1 className="font-display text-3xl font-normal text-ink tracking-tight">Inventory</h1>
          <p className="font-ui text-sm text-olive-ui mt-0.5">Studio stock and shop stock in one list. Adjust inline, changes are saved instantly.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" className="font-ui text-sm font-normal text-ink border border-sunken bg-white px-4 py-2 rounded-pill hover:bg-sunken transition-colors flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10h14M3 5h14M3 15h8"/></svg>
            Stock history
          </button>
          <button type="button" className="font-ui text-sm font-normal text-white bg-ink px-4 py-2 rounded-pill hover:bg-ink/90 transition-colors flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4v12M4 10l6 6 6-6"/></svg>
            Receive stock
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-0.5 bg-sunken p-1 rounded-pill">
          {TABS.map(t => (
            <button key={t.key} type="button" onClick={() => setTab(t.key)}
              className={`font-ui text-sm px-4 py-1.5 rounded-pill transition-colors whitespace-nowrap ${
                tab === t.key
                  ? "bg-white text-ink font-normal shadow-sm"
                  : "text-olive-ui hover:text-ink font-normal"
              }`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : error ? (
        <ErrorMsg message={error} />
      ) : visible.length === 0 ? (
        <EmptyState message="Nothing matches this filter." />
      ) : (
        <div className="bg-white rounded-card shadow-card overflow-hidden">
          <div className="flex items-center gap-4 px-4 py-2.5 border-b border-sunken">
            <div className="flex-1 font-ui text-xs text-olive-ui font-normal">Item</div>
            <div className="w-28 font-ui text-xs text-olive-ui font-normal shrink-0">Location</div>
            <div className="w-32 font-ui text-xs text-olive-ui font-normal shrink-0">On hand</div>
            <div className="w-20 font-ui text-xs text-olive-ui font-normal shrink-0">Reorder at</div>
            <div className="w-28 font-ui text-xs text-olive-ui font-normal shrink-0">Incoming</div>
            <div className="w-24 font-ui text-xs text-olive-ui font-normal shrink-0">Status</div>
          </div>

          {visible.map((p, i) => (
            <div key={p.id}>
              <div className="flex items-center gap-4 px-4 py-3">
                <div className="flex-1 min-w-0 flex items-center gap-3">
                  <div className="w-12 h-10 rounded-tight bg-sunken shrink-0 overflow-hidden">
                    {p.imageUrls[0] ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={p.imageUrls[0]} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="font-ui text-xs font-normal text-olive-ui">{p.name.charAt(0)}</span>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-ui text-sm font-normal text-ink truncate">{p.name}</p>
                    <p className="font-ui text-xs text-olive-ui">{p.sku ?? "—"}</p>
                  </div>
                </div>
                <div className="w-28 shrink-0"><span className="font-ui text-sm text-olive-ui">{p.location ?? "—"}</span></div>
                <div className="w-32 shrink-0"><StockStepper product={p} onUpdate={handleUpdate} /></div>
                <div className="w-20 shrink-0"><span className="font-ui text-sm text-ink">{p.reorderAt ?? "—"}</span></div>
                <div className="w-28 shrink-0">
                  <span className="font-ui text-sm text-olive-ui">
                    {p.incomingStock && p.incomingDate
                      ? `${p.incomingStock} on ${fmtDate(p.incomingDate)}`
                      : p.incomingStock ? `${p.incomingStock} ordered` : "—"}
                  </span>
                </div>
                <div className="w-24 shrink-0"><StatusBadge status={getStatus(p)} /></div>
              </div>
              {i < visible.length - 1 && <div className="h-px bg-sunken mx-4" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
