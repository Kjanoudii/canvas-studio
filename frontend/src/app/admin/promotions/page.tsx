"use client";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Badge, Spinner, EmptyState, ErrorMsg, useAsync } from "@/components/admin/ui";

interface Promotion {
  id: number; name: string; code?: string;
  promotionType: string; value: number; valueType: string;
  appliesTo: string; usageCount: number; usageLimit?: number;
  endsAt?: string; isActive: boolean; isExpired: boolean; createdAt: string;
}

type FilterTab = "all" | "discount" | "automatic" | "bundle" | "expired";

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "all",       label: "All" },
  { key: "discount",  label: "Discount codes" },
  { key: "automatic", label: "Automatic" },
  { key: "bundle",    label: "Bundles" },
  { key: "expired",   label: "Expired" },
];

function IconTag() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.16 11.17l-5.97 5.97a1.67 1.67 0 01-2.36 0L2 10.33V2h8.33l6.83 6.83a1.67 1.67 0 010 2.34z" />
      <circle cx="5.83" cy="5.83" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconSparkle() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2v3M10 15v3M2 10h3M15 10h3M4.22 4.22l2.12 2.12M13.66 13.66l2.12 2.12M4.22 15.78l2.12-2.12M13.66 6.34l2.12-2.12" />
    </svg>
  );
}

function IconBundle() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="7" height="7" rx="1.5" />
      <rect x="11" y="2" width="7" height="7" rx="1.5" />
      <rect x="2" y="11" width="7" height="7" rx="1.5" />
      <rect x="11" y="11" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function IconX() {
  return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="15" y1="5" x2="5" y2="15" /><line x1="5" y1="5" x2="15" y2="15" /></svg>;
}

function IconCheck() {
  return <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10l5 5 7-7" /></svg>;
}

type PromoTypeKey = "DiscountCode" | "Automatic" | "GiftCard" | "Bundle";

const TYPE_CONFIG: Record<PromoTypeKey, { label: string; icon: React.ReactNode; bg: string; color: string }> = {
  DiscountCode: { label: "Discount code", icon: <IconTag />,     bg: "bg-accent/10",   color: "text-accent" },
  Automatic:    { label: "Automatic",     icon: <IconSparkle />, bg: "bg-brand/10",    color: "text-brand" },
  GiftCard:     { label: "Gift card",     icon: <IconBundle />,  bg: "bg-warning/10",  color: "text-warning" },
  Bundle:       { label: "Bundle",        icon: <IconBundle />,  bg: "bg-info/10",     color: "text-info" },
};

function typeConfig(key: string) {
  return TYPE_CONFIG[key as PromoTypeKey] ?? TYPE_CONFIG.DiscountCode;
}

function StatCard({ icon, value, label, bg, color }: { icon: React.ReactNode; value: string; label: string; bg: string; color: string }) {
  return (
    <div className="bg-white rounded-card p-5 border border-black/5 shadow-sm flex items-center gap-4">
      <div className={`w-10 h-10 rounded-inner flex items-center justify-center shrink-0 ${bg} ${color}`}>{icon}</div>
      <div>
        <p className="font-display text-2xl font-normal text-gray-900 leading-none">{value}</p>
        <p className="font-ui text-xs text-olive-ui mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function UsageBar({ used, limit }: { used: number; limit?: number }) {
  if (!limit) return <span className="font-ui text-sm text-gray-700">{used} <span className="text-gray-400 text-xs">/ ∞</span></span>;
  const pct = Math.min((used / limit) * 100, 100);
  const color = pct >= 90 ? "bg-danger" : pct >= 60 ? "bg-warning" : "bg-info";
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 h-1.5 bg-sunken rounded-pill overflow-hidden">
        <div className={`h-full rounded-pill ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-ui text-xs text-gray-500 whitespace-nowrap">{used}{limit ? `/${limit}` : ""}</span>
    </div>
  );
}

const PROMO_TYPES = [
  { key: "DiscountCode", label: "Discount code", description: "Customers type a code at checkout.", example: "e.g. SUMMER10 for 10% off", iconBg: "bg-accent/10", iconColor: "text-accent", icon: <IconTag /> },
  { key: "Automatic",    label: "Automatic offer", description: "Applies by itself when the cart matches a rule.", example: "e.g. 2+ seats get 15% off", iconBg: "bg-brand/10", iconColor: "text-brand", icon: <IconSparkle /> },
  { key: "Bundle",       label: "Bundle or package", description: "Sell several sessions or items for one price.", example: "e.g. 3-session pottery pack", iconBg: "bg-info/10", iconColor: "text-info", icon: <IconBundle /> },
];

function ChooseTypeModal({ onClose, onSelect }: { onClose: () => void; onSelect: (type: string) => void }) {
  const [selected, setSelected] = useState("DiscountCode");
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-panel shadow-2xl w-full max-w-[760px] p-8 relative">
        <div className="flex items-start gap-4 mb-6">
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-2xl font-normal text-gray-900 tracking-tight">What do you want to create?</h2>
            <p className="font-ui text-sm text-olive-ui mt-1">Pick a type. You can set who can use it and for how long on the next step.</p>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-pill bg-sunken flex items-center justify-center text-olive-ui hover:text-gray-900 transition shrink-0">
            <IconX />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-4 mb-6">
          {PROMO_TYPES.map(t => {
            const comingSoon = t.key !== "DiscountCode";
            return (
              <div key={t.key}
                className={`relative text-left p-5 rounded-card border-2 transition-all ${
                  comingSoon
                    ? "border-transparent bg-page opacity-60 cursor-not-allowed select-none"
                    : selected === t.key
                      ? "border-accent bg-white shadow-sm cursor-pointer"
                      : "border-transparent bg-page hover:border-black/10 cursor-pointer"
                }`}
                onClick={() => !comingSoon && setSelected(t.key)}>
                {comingSoon && (
                  <span className="absolute top-3 right-3 font-ui text-[10px] font-medium text-olive-ui bg-sunken rounded-pill px-2 py-0.5 tracking-wide">
                    Coming soon
                  </span>
                )}
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-tight flex items-center justify-center shrink-0 ${t.iconBg} ${t.iconColor}`}>{t.icon}</div>
                  {!comingSoon && selected === t.key && (
                    <div className="ml-auto w-5 h-5 rounded-pill bg-accent flex items-center justify-center text-white"><IconCheck /></div>
                  )}
                </div>
                <p className="font-display text-base font-normal text-gray-900 mb-1">{t.label}</p>
                <p className="font-ui text-xs text-olive-ui mb-2">{t.description}</p>
                <span className="font-ui text-[11px] text-olive-ui bg-sunken rounded-pill px-2.5 py-1">{t.example}</span>
              </div>
            );
          })}
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="font-ui text-sm font-normal px-5 py-2.5 rounded-pill text-gray-700 hover:bg-sunken transition">Cancel</button>
          <button onClick={() => onSelect(selected)} className="font-ui text-sm font-normal bg-ink text-white px-5 py-2.5 rounded-pill hover:opacity-90 transition">Continue →</button>
        </div>
      </div>
    </div>
  );
}

export default function PromotionsPage() {
  const router = useRouter();
  const { data: promotions, loading, error } = useAsync<Promotion[]>(() => api.get("/api/promotions"));
  const [tab, setTab] = useState<FilterTab>("all");
  const [chooseTypeOpen, setChooseTypeOpen] = useState(false);

  const list = promotions ?? [];
  const activeCount = list.filter(p => p.isActive && !p.isExpired).length;
  const totalUses   = list.reduce((s, p) => s + p.usageCount, 0);

  const filtered = list.filter(p => {
    if (tab === "expired")   return p.isExpired;
    if (tab === "discount")  return p.promotionType === "DiscountCode" && !p.isExpired;
    if (tab === "automatic") return p.promotionType === "Automatic" && !p.isExpired;
    if (tab === "bundle")    return p.promotionType === "Bundle" && !p.isExpired;
    return !p.isExpired;
  });

  const countFor = useCallback((t: FilterTab) => {
    if (t === "all")       return list.filter(p => !p.isExpired).length;
    if (t === "expired")   return list.filter(p => p.isExpired).length;
    if (t === "discount")  return list.filter(p => p.promotionType === "DiscountCode" && !p.isExpired).length;
    if (t === "automatic") return list.filter(p => p.promotionType === "Automatic" && !p.isExpired).length;
    if (t === "bundle")    return list.filter(p => p.promotionType === "Bundle" && !p.isExpired).length;
    return 0;
  }, [list]);

  function handleSelectType(type: string) {
    setChooseTypeOpen(false);
    if (type === "DiscountCode") router.push("/admin/promotions/new/discount-code");
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-[32px] font-normal text-gray-900 tracking-tight leading-tight">Promotions</h1>
          <p className="font-ui text-sm text-olive-ui mt-1">Manage discount codes and promotions</p>
        </div>
        <button onClick={() => setChooseTypeOpen(true)}
          className="font-ui text-sm font-normal bg-ink text-white rounded-pill px-5 py-2.5 hover:opacity-90 transition flex items-center gap-2 shrink-0">
          + New promotion
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard icon={<IconTag />}     value={String(activeCount)} label="Active promotions" bg="bg-accent/10" color="text-accent" />
        <StatCard icon={<IconSparkle />} value="—" label="Revenue with promos" bg="bg-brand/10" color="text-brand" />
        <StatCard icon={<IconBundle />}  value={String(totalUses)} label="Total redemptions" bg="bg-info/10" color="text-info" />
      </div>

      <div className="flex gap-2 mb-5">
        <div className="bg-sunken rounded-pill p-1 flex gap-1">
          {FILTER_TABS.map(t => {
            const count = countFor(t.key);
            return (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`font-ui text-sm font-normal px-4 py-1.5 rounded-pill transition-all ${
                  tab === t.key ? "bg-white text-gray-900 shadow-sm" : "text-olive-ui hover:text-gray-700"
                }`}>
                {t.label}
                {!loading && count > 0 && (
                  <span className={`ml-1.5 font-ui text-[11px] font-normal ${tab === t.key ? "text-accent" : "text-olive-ui"}`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? <Spinner /> : error ? <ErrorMsg message={error} /> : filtered.length === 0 ? (
        <EmptyState message={tab === "all" ? "No promotions yet. Create your first promotion to get started." : `No ${tab} promotions.`} />
      ) : (
        <div className="bg-white rounded-card border border-black/5 shadow-sm overflow-hidden">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-page border-b border-black/5">
                {["Promotion", "Type", "Applies to", "Usage", "Ends", "Status", ""].map(h => (
                  <th key={h} className="font-ui text-[10px] font-normal uppercase tracking-wide text-olive-ui text-left px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => {
                const cfg = typeConfig(p.promotionType);
                const isExpired = p.isExpired || (!!p.endsAt && new Date(p.endsAt) < new Date());
                return (
                  <tr key={p.id} className="border-b border-black/5 last:border-0 hover:bg-sunken/30 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-inner flex items-center justify-center shrink-0 ${cfg.bg} ${cfg.color}`}>{cfg.icon}</div>
                        <div>
                          <p className="font-ui text-sm font-normal text-gray-900">{p.name || p.code || `Promotion #${p.id}`}</p>
                          {p.code && <p className="font-mono text-[11px] text-olive-ui mt-0.5">{p.code}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`font-ui text-[11px] font-normal px-2.5 py-0.5 rounded-pill ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
                    </td>
                    <td className="px-4 py-3.5"><span className="font-ui text-sm text-gray-700">{p.appliesTo ?? "Everything"}</span></td>
                    <td className="px-4 py-3.5"><UsageBar used={p.usageCount} limit={p.usageLimit} /></td>
                    <td className="px-4 py-3.5">
                      {p.endsAt ? (
                        <span className={`font-ui text-sm ${isExpired ? "text-danger" : "text-gray-500"}`}>
                          {new Date(p.endsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      ) : <span className="font-ui text-sm text-gray-400">No end date</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge status={isExpired ? "Expired" : p.isActive ? "Active" : "Inactive"} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button onClick={() => router.push(`/admin/promotions/${p.id}/edit`)} className="font-ui text-xs font-normal text-accent hover:underline">Edit</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {chooseTypeOpen && <ChooseTypeModal onClose={() => setChooseTypeOpen(false)} onSelect={handleSelectType} />}
    </div>
  );
}
