"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import {
  PageHeader, Badge, Button, Modal, Field,
  inputCls, Spinner, EmptyState, ErrorMsg, ConfirmDialog, useAsync,
} from "@/components/admin/ui";

interface DiscountCode {
  id: number; code: string; type: string; value: number;
  minOrderAmount?: number; usageLimit?: number; usageCount: number;
  expiresAt?: string; isActive: boolean; createdAt: string;
}

const DISCOUNT_TYPES = [
  {
    key: "Percentage",
    label: "Percentage",
    description: "e.g. 20% off",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="9" r="2" /><circle cx="15" cy="15" r="2" />
        <line x1="6" y1="18" x2="18" y2="6" />
      </svg>
    ),
  },
  {
    key: "FixedAmount",
    label: "Fixed Amount",
    description: "e.g. 5.000 KWD off",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
  },
];

const EMPTY_FORM = { code: "", type: "Percentage", value: "", minOrderAmount: "", usageLimit: "", expiresAt: "" };

function IconTag({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}

function IconBanknote({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2" />
      <path d="M6 12h.01M18 12h.01" />
    </svg>
  );
}

function IconGift({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 12 20 22 4 22 4 12" />
      <rect x="2" y="7" width="20" height="5" />
      <line x1="12" y1="22" x2="12" y2="7" />
      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
      <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
    </svg>
  );
}

function IconCheckCircle({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function PromoStatCard({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="bg-white rounded-card p-4 flex items-center gap-3 border border-black/5">
      <div className="w-10 h-10 rounded-inner bg-accent/10 flex items-center justify-center text-accent shrink-0">
        {icon}
      </div>
      <div>
        <p className="font-display text-2xl font-normal text-gray-900 leading-none">{value}</p>
        <p className="font-ui text-xs text-olive-ui mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function PromoTypeIcon({ type }: { type: string }) {
  const cls = "w-7 h-7 rounded-inner bg-sunken flex items-center justify-center text-olive-ui shrink-0";
  if (type === "FixedAmount") return <div className={cls}><IconBanknote size={14} /></div>;
  return <div className={cls}><IconTag size={14} /></div>;
}

function CodeChip({ code, copied, onCopy }: { code: string; copied: boolean; onCopy: () => void }) {
  return (
    <button type="button" onClick={onCopy}
      className="inline-flex items-center gap-1.5 font-mono text-sm font-normal bg-sunken text-brand px-2.5 py-1 rounded-tight hover:bg-accent/10 transition-colors group">
      {code}
      <span className="text-gray-400 group-hover:text-accent transition-colors">
        {copied ? (
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#3F6764" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8l3 3 7-7" />
          </svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="5" width="8" height="8" rx="1.5" /><path d="M3 11V3h8" />
          </svg>
        )}
      </span>
    </button>
  );
}

function UsageBar({ used, limit }: { used: number; limit?: number }) {
  if (!limit) {
    return <span className="font-ui text-sm text-gray-700">{used} <span className="text-gray-400 text-xs">/ ∞</span></span>;
  }
  const pct = Math.min((used / limit) * 100, 100);
  const color = pct >= 90 ? "bg-danger" : pct >= 60 ? "bg-warning" : "bg-info";
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 h-1.5 bg-sunken rounded-pill overflow-hidden">
        <div className={`h-full rounded-pill transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-ui text-xs text-gray-500 whitespace-nowrap">{used}/{limit}</span>
    </div>
  );
}

export default function DiscountCodesPage() {
  const { data: codes, loading, error, reload } = useAsync<DiscountCode[]>(() =>
    api.get("/api/discount-codes")
  );
  const [modal, setModal]           = useState<"create" | null>(null);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [formError, setFormError]   = useState("");
  const [saving, setSaving]         = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<DiscountCode | null>(null);
  const [copiedId, setCopiedId]     = useState<number | null>(null);

  function field(k: keyof typeof EMPTY_FORM, v: string) {
    setForm(f => ({ ...f, [k]: v }));
  }

  function copyCode(c: DiscountCode) {
    navigator.clipboard.writeText(c.code).then(() => {
      setCopiedId(c.id);
      setTimeout(() => setCopiedId(null), 1500);
    });
  }

  async function create() {
    if (!form.code || !form.value) { setFormError("Code and value are required."); return; }
    setSaving(true); setFormError("");
    try {
      await api.post("/api/discount-codes", {
        code: form.code,
        type: form.type,
        value: Number(form.value),
        minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      });
      setModal(null);
      setForm(EMPTY_FORM);
      reload();
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  async function toggleActive(c: DiscountCode) {
    try {
      await api.put(`/api/discount-codes/${c.id}`, {
        isActive: !c.isActive,
        usageLimit: c.usageLimit ?? null,
        expiresAt: c.expiresAt ?? null,
      });
      reload();
    } catch {}
  }

  async function deleteCode(c: DiscountCode) {
    try {
      await api.del(`/api/discount-codes/${c.id}`);
      setConfirmDelete(null);
      reload();
    } catch {}
  }

  if (loading) return <Spinner />;
  if (error) return <ErrorMsg message={error} />;

  const list = codes ?? [];
  const active = list.filter(c => c.isActive).length;
  const totalRedemptions = list.reduce((sum, c) => sum + c.usageCount, 0);

  return (
    <div>
      <PageHeader
        title="Discount Codes"
        action={
          <Button onClick={() => { setForm(EMPTY_FORM); setFormError(""); setModal("create"); }}>
            + New Code
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <PromoStatCard icon={<IconTag />}         value={String(active)}            label="Active codes" />
        <PromoStatCard icon={<IconBanknote />}    value="--"                        label="Revenue with codes" />
        <PromoStatCard icon={<IconGift />}        value="--"                        label="Gift card balance" />
        <PromoStatCard icon={<IconCheckCircle />} value={String(totalRedemptions)}  label="Redemptions" />
      </div>

      {list.length === 0 ? (
        <EmptyState message="No discount codes yet." />
      ) : (
        <div className="bg-white rounded-card border border-black/5 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-black/5">
                <th className="px-4 py-3.5 w-10" />
                <th className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui px-5 py-3.5 text-left">Code</th>
                <th className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui px-5 py-3.5 text-left">Discount</th>
                <th className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui px-5 py-3.5 text-left">Min Order</th>
                <th className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui px-5 py-3.5 text-left">Usage</th>
                <th className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui px-5 py-3.5 text-left">Expires</th>
                <th className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui px-5 py-3.5 text-left">Status</th>
                <th className="px-5 py-3.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {list.map(c => {
                const isExpired = !!c.expiresAt && new Date(c.expiresAt) < new Date();
                return (
                  <tr key={c.id} className="hover:bg-black/[0.01] transition-colors">
                    <td className="px-4 py-4"><PromoTypeIcon type={c.type} /></td>
                    <td className="px-5 py-4">
                      <CodeChip code={c.code} copied={copiedId === c.id} onCopy={() => copyCode(c)} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-ui text-[10px] font-normal uppercase tracking-[0.08em] text-olive-ui px-1.5 py-0.5 rounded-mark bg-sunken">
                          {c.type === "Percentage" ? "%" : "KWD"}
                        </span>
                        <span className="font-display font-normal text-gray-900">
                          {c.type === "Percentage" ? `${c.value}%` : `${c.value.toFixed(3)}`}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-ui text-sm text-gray-500">
                      {c.minOrderAmount ? `${c.minOrderAmount.toFixed(3)} KWD` : "—"}
                    </td>
                    <td className="px-5 py-4">
                      <UsageBar used={c.usageCount} limit={c.usageLimit} />
                    </td>
                    <td className="px-5 py-4">
                      {c.expiresAt ? (
                        <span className={`font-ui text-sm ${isExpired ? "text-danger font-normal" : "text-gray-500"}`}>
                          {new Date(c.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                          {isExpired && <span className="ml-1 text-[10px] font-normal uppercase tracking-[0.06em]">(expired)</span>}
                        </span>
                      ) : (
                        <span className="font-ui text-sm text-gray-400">No expiry</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <Badge status={c.isActive && !isExpired ? "Active" : "Inactive"} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="secondary" onClick={() => toggleActive(c)}>
                          {c.isActive ? "Disable" : "Enable"}
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setConfirmDelete(c)}>Delete</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modal === "create" && (
        <Modal title="New Discount Code" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <div>
              <p className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-brand mb-2">Type</p>
              <div className="grid grid-cols-2 gap-2">
                {DISCOUNT_TYPES.map(t => (
                  <button key={t.key} type="button" onClick={() => field("type", t.key)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-inner border-2 transition-all text-left ${
                      form.type === t.key
                        ? "border-accent bg-accent/5 text-accent"
                        : "border-black/8 bg-sunken text-gray-500 hover:border-black/15"
                    }`}>
                    <span className="shrink-0">{t.icon}</span>
                    <div>
                      <p className={`font-ui text-sm font-normal leading-tight ${form.type === t.key ? "text-accent" : "text-gray-800"}`}>{t.label}</p>
                      <p className="font-ui text-[11px] text-gray-400 mt-0.5">{t.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <Field label="Code">
              <input className={inputCls} placeholder="e.g. SUMMER20"
                value={form.code}
                onChange={e => field("code", e.target.value.toUpperCase())} />
            </Field>

            <Field label={form.type === "Percentage" ? "Discount %" : "Discount Amount (KWD)"}>
              <input type="number" className={inputCls}
                placeholder={form.type === "Percentage" ? "e.g. 20" : "e.g. 5.000"}
                value={form.value}
                onChange={e => field("value", e.target.value)} />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Min Order (KWD)">
                <input type="number" className={inputCls} placeholder="Optional"
                  value={form.minOrderAmount}
                  onChange={e => field("minOrderAmount", e.target.value)} />
              </Field>
              <Field label="Usage Limit">
                <input type="number" className={inputCls} placeholder="Unlimited"
                  value={form.usageLimit}
                  onChange={e => field("usageLimit", e.target.value)} />
              </Field>
            </div>

            <Field label="Expiry Date">
              <input type="date" className={inputCls}
                value={form.expiresAt}
                onChange={e => field("expiresAt", e.target.value)} />
            </Field>

            {formError && <ErrorMsg message={formError} />}

            <div className="flex gap-3 justify-end pt-2">
              <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
              <Button onClick={create} disabled={saving}>{saving ? "Creating…" : "Create Code"}</Button>
            </div>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <ConfirmDialog
          message={`Delete discount code "${confirmDelete.code}"? This cannot be undone.`}
          onConfirm={() => deleteCode(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
