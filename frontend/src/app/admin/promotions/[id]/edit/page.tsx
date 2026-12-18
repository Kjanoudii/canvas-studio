"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { api } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

type ValueType = "Percentage" | "FixedAmount" | "FreeSeat";
type MinReq    = "none" | "spend" | "seats";

type ApplyKey = "Everything" | "Workshops" | "WalkIns" | "ShopProducts" | "PrivateEvents" | "GiftCards";
type WhoKey   = "Everyone" | "NewCustomers" | "Members" | "SpecificCustomers";

interface DiscountCodeResponse {
  id: number;
  code: string;
  name?: string;
  type: string;
  promotionType: string;
  value: number;
  capAmount?: number;
  minOrderAmount?: number;
  usageLimit?: number;
  usageCount: number;
  onePerCustomer: boolean;
  combineWithGiftCards: boolean;
  combineWithOtherPromotions: boolean;
  appliesTo: string;
  whoCanUse: string;
  startsAt?: string;
  expiresAt?: string;
  isActive: boolean;
  createdAt: string;
}

const APPLIES_OPTS: { key: ApplyKey; label: string }[] = [
  { key: "Everything",    label: "Everything" },
  { key: "Workshops",     label: "Workshops" },
  { key: "WalkIns",       label: "Walk-ins" },
  { key: "ShopProducts",  label: "Shop products" },
  { key: "PrivateEvents", label: "Private events" },
  { key: "GiftCards",     label: "Gift cards" },
];

const WHO_OPTS: { key: WhoKey; label: string }[] = [
  { key: "Everyone",          label: "Everyone" },
  { key: "NewCustomers",      label: "New customers" },
  { key: "Members",           label: "Members" },
  { key: "SpecificCustomers", label: "Specific customers" },
];

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconChevRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 5l5 5-5 5" />
    </svg>
  );
}

function IconBrowse() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="9" r="6" />
      <path d="M15 15l3 3" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg width="10" height="10" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10l5 5 7-7" />
    </svg>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StepBadge({ n }: { n: number }) {
  return (
    <div className="bg-ink rounded-pill px-2.5 py-0.5 shrink-0">
      <span className="font-ui text-xs text-cream">{n}</span>
    </div>
  );
}

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-card shadow-sm p-6 flex flex-col gap-4 w-full">
      {children}
    </div>
  );
}

function SectionHead({ n, title, sub }: { n: number; title: string; sub?: string }) {
  return (
    <div className="flex gap-3 items-center">
      <StepBadge n={n} />
      <div className="flex flex-col gap-0.5 min-w-0">
        <p className="font-display text-lg font-normal text-gray-900 tracking-tight leading-snug">{title}</p>
        {sub && <p className="font-ui text-[13px] text-olive-ui leading-snug">{sub}</p>}
      </div>
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="font-ui text-sm font-normal text-gray-900">{children}</p>;
}

function FieldHelper({ children }: { children: React.ReactNode }) {
  return <p className="font-ui text-xs text-olive-ui">{children}</p>;
}

function TextInput({
  label, value, onChange, placeholder, helper, disabled,
}: {
  label?: string; value: string; onChange?: (v: string) => void; placeholder?: string; helper?: string; disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5 flex-1 min-w-0">
      {label && <FieldLabel>{label}</FieldLabel>}
      <input
        type="text"
        value={value}
        onChange={e => onChange?.(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full rounded-inner px-3.5 py-3 font-ui text-sm border-2 border-transparent outline-none transition ${
          disabled
            ? "bg-page text-olive-ui cursor-not-allowed"
            : "bg-sunken text-gray-900 placeholder-gray-400 focus:bg-white focus:border-accent"
        }`}
      />
      {helper && <FieldHelper>{helper}</FieldHelper>}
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
      className={`relative shrink-0 w-10 h-6 rounded-pill transition-colors duration-200 ${on ? "bg-brand" : "bg-sunken"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-pill bg-white shadow transition-transform duration-200 ${on ? "translate-x-4" : "translate-x-0"}`} />
    </button>
  );
}

function SelectableChip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`font-ui text-[13px] font-normal px-3.5 py-2 rounded-pill flex items-center gap-1.5 transition-all shrink-0 ${
        selected ? "bg-ink text-cream" : "bg-sunken text-olive-ui hover:text-gray-900"
      }`}
    >
      {selected && <IconCheck />}
      {label}
    </button>
  );
}

function RadioRow({ label, sub, checked, onClick }: { label: string; sub?: string; checked: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex gap-3 items-center px-3.5 py-3 rounded-inner border-2 transition-all text-left ${
        checked ? "bg-white border-accent" : "bg-page border-transparent"
      }`}
    >
      <div className={`w-5 h-5 rounded-pill border-2 flex items-center justify-center shrink-0 transition-colors ${
        checked ? "border-accent bg-accent" : "border-olive-ui bg-white"
      }`}>
        {checked && <div className="w-2 h-2 rounded-pill bg-white" />}
      </div>
      <div className="flex flex-col gap-0.5 min-w-0">
        <p className="font-ui text-sm font-normal text-gray-900">{label}</p>
        {sub && <p className="font-ui text-xs text-olive-ui">{sub}</p>}
      </div>
    </button>
  );
}

function ToggleRow({ label, sub, on, onChange }: { label: string; sub: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex gap-3 items-center w-full">
      <div className="flex flex-col gap-0.5 flex-1 min-w-0">
        <p className="font-ui text-sm font-normal text-gray-900">{label}</p>
        <p className="font-ui text-xs text-olive-ui">{sub}</p>
      </div>
      <Toggle on={on} onChange={onChange} />
    </div>
  );
}

function SummaryBullet({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 items-start">
      <div className="w-1.5 h-3.5 mt-0.5 flex items-center justify-center shrink-0">
        <div className="w-1.5 h-1.5 rounded-pill bg-accent" />
      </div>
      <p className="font-ui text-[13px] text-cream leading-snug flex-1">{children}</p>
    </div>
  );
}

// ─── Summary computation ──────────────────────────────────────────────────────

function buildSummary(state: {
  code: string; valueType: ValueType; pctOff: string; capAmount: string; fixedAmount: string;
  appliesTo: ApplyKey[]; minReq: MinReq; minSpend: string; minSeats: string; whoCanUse: WhoKey[];
  limitTotal: boolean; totalLimit: string; onePerCustomer: boolean;
  combineGiftCards: boolean; combinePromos: boolean; startsAt: string; endsAt: string;
}): string[] {
  const bullets: string[] = [];

  if (state.valueType === "Percentage" && state.pctOff) {
    const applies = state.appliesTo.filter(k => k !== "Everything");
    const applyLabel = state.appliesTo.includes("Everything")
      ? "everything"
      : applies.map(k => APPLIES_OPTS.find(o => o.key === k)?.label ?? k).join(", ").toLowerCase();
    const cap = state.capAmount ? ` (capped at ${state.capAmount} KWD)` : "";
    bullets.push(`${state.pctOff}% off ${applyLabel}${cap}`);
  } else if (state.valueType === "FixedAmount" && state.fixedAmount) {
    bullets.push(`${state.fixedAmount} KWD off`);
  } else if (state.valueType === "FreeSeat") {
    bullets.push("Free seat discount");
  }

  if (state.minReq === "spend" && state.minSpend) {
    bullets.push(`Cart must reach ${state.minSpend} KWD`);
  } else if (state.minReq === "seats" && state.minSeats) {
    bullets.push(`Booking must include at least ${state.minSeats} seats`);
  }

  const who = state.whoCanUse.includes("Everyone")
    ? "Everyone"
    : state.whoCanUse.map(k => WHO_OPTS.find(o => o.key === k)?.label ?? k).join(", ");
  const perCust = state.onePerCustomer ? ", once per customer" : "";
  const total   = state.limitTotal && state.totalLimit ? `, ${state.totalLimit} uses in total` : "";
  if (who || perCust || total) bullets.push(`${who}${perCust}${total}`);

  if (!state.combinePromos) {
    if (state.combineGiftCards) bullets.push("Works with gift cards, not with other promotions");
  }
  if (state.combinePromos) {
    const parts = ["other promotions"];
    if (state.combineGiftCards) parts.unshift("gift cards");
    bullets.push(`Combines with ${parts.join(" and ")}`);
  }

  if (state.startsAt && state.endsAt) bullets.push(`${state.startsAt} to ${state.endsAt}`);
  else if (state.startsAt) bullets.push(`Starts ${state.startsAt}`);

  return bullets;
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function EditDiscountCodePage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const numId = parseInt(id, 10);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [code,           setCode]           = useState("");
  const [valueType,      setValueType]      = useState<ValueType>("Percentage");
  const [pctOff,         setPctOff]         = useState("");
  const [capAmount,      setCapAmount]      = useState("");
  const [fixedAmount,    setFixedAmount]    = useState("");
  const [appliesTo,      setAppliesTo]      = useState<ApplyKey[]>(["Everything"]);
  const [minReq,         setMinReq]         = useState<MinReq>("none");
  const [minSpend,       setMinSpend]       = useState("");
  const [minSeats,       setMinSeats]       = useState("");
  const [whoCanUse,      setWhoCanUse]      = useState<WhoKey[]>(["Everyone"]);
  const [limitTotal,     setLimitTotal]     = useState(false);
  const [totalLimit,     setTotalLimit]     = useState("");
  const [onePerCustomer, setOnePerCustomer] = useState(false);
  const [combineGiftCards, setCombineGiftCards] = useState(false);
  const [combinePromos,  setCombinePromos]  = useState(false);
  const [startsAt,       setStartsAt]       = useState("");
  const [endsAt,         setEndsAt]         = useState("");
  const [isActive,       setIsActive]       = useState(false);

  const [browseOpen, setBrowseOpen]         = useState(false);
  const [workshopList, setWorkshopList]     = useState<{ id: number; title: string }[]>([]);
  const [workshopListLoading, setWLL]       = useState(false);
  const [selectedWorkshopIds, setSelectedWorkshopIds] = useState<Set<number>>(new Set());

  // Load existing code
  useEffect(() => {
    setLoading(true);
    api.get<DiscountCodeResponse>(`/api/discount-codes/${numId}`)
      .then(d => {
        setCode(d.code);
        const vt = d.type as ValueType;
        setValueType(vt);
        if (vt === "Percentage") setPctOff(String(d.value));
        if (vt === "FixedAmount") setFixedAmount(String(d.value));
        if (d.capAmount) setCapAmount(String(d.capAmount));
        const applies = d.appliesTo.split(",").filter(Boolean) as ApplyKey[];
        setAppliesTo(applies.length > 0 ? applies : ["Everything"]);
        const who = d.whoCanUse.split(",").filter(Boolean) as WhoKey[];
        setWhoCanUse(who.length > 0 ? who : ["Everyone"]);
        if (d.minOrderAmount && d.minOrderAmount > 0) {
          setMinReq("spend");
          setMinSpend(String(d.minOrderAmount));
        }
        if (d.usageLimit) {
          setLimitTotal(true);
          setTotalLimit(String(d.usageLimit));
        }
        setOnePerCustomer(d.onePerCustomer);
        setCombineGiftCards(d.combineWithGiftCards);
        setCombinePromos(d.combineWithOtherPromotions);
        setIsActive(d.isActive);
        if (d.startsAt) setStartsAt(d.startsAt.slice(0, 10));
        if (d.expiresAt) setEndsAt(d.expiresAt.slice(0, 10));
      })
      .catch(() => setLoadError("Could not load this discount code."))
      .finally(() => setLoading(false));
  }, [numId]);

  async function openBrowse() {
    setBrowseOpen(true);
    if (workshopList.length > 0) return;
    setWLL(true);
    try {
      const data = await api.get<{ id: number; title: string }[]>("/api/workshops/admin/all");
      setWorkshopList(data);
    } catch { setWorkshopList([]); }
    finally { setWLL(false); }
  }

  function toggleWorkshop(wsId: number) {
    setSelectedWorkshopIds(prev => {
      const next = new Set(prev);
      if (next.has(wsId)) next.delete(wsId); else next.add(wsId);
      return next;
    });
  }

  function toggleApply(key: ApplyKey) {
    if (key === "Everything") { setAppliesTo(["Everything"]); return; }
    setAppliesTo(prev => {
      const without = prev.filter(k => k !== "Everything" && k !== key);
      const added   = prev.includes(key) ? without : [...without, key];
      return added.length === 0 ? ["Everything"] : added;
    });
  }

  function toggleWho(key: WhoKey) {
    if (key === "Everyone") { setWhoCanUse(["Everyone"]); return; }
    setWhoCanUse(prev => {
      const without = prev.filter(k => k !== "Everyone" && k !== key);
      const added   = prev.includes(key) ? without : [...without, key];
      return added.length === 0 ? ["Everyone"] : added;
    });
  }

  async function handleSave() {
    setSaving(true); setSaveError("");
    try {
      await api.put(`/api/discount-codes/${numId}`, {
        name: code,
        type: valueType,
        value: valueType === "Percentage" ? parseFloat(pctOff || "0") : parseFloat(fixedAmount || "0"),
        capAmount: capAmount ? parseFloat(capAmount) : null,
        minOrderAmount: minReq === "spend" ? parseFloat(minSpend || "0") : minReq === "seats" ? parseInt(minSeats || "0") : null,
        appliesTo: appliesTo.join(","),
        whoCanUse: whoCanUse.join(","),
        usageLimit: limitTotal ? parseInt(totalLimit || "0") : null,
        onePerCustomer,
        combineWithGiftCards: combineGiftCards,
        combineWithOtherPromotions: combinePromos,
        startsAt: startsAt || null,
        expiresAt: endsAt || null,
        isActive,
      });
      router.push("/admin/promotions");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  const summaryBullets = buildSummary({
    code, valueType, pctOff, capAmount, fixedAmount, appliesTo,
    minReq, minSpend, minSeats, whoCanUse, limitTotal, totalLimit,
    onePerCustomer, combineGiftCards, combinePromos, startsAt, endsAt,
  });

  const showSpecificWorkshops = appliesTo.includes("Workshops") && !appliesTo.includes("Everything");

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <p className="font-ui text-sm text-olive-ui">Loading…</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <p className="font-ui text-sm text-danger">{loadError}</p>
      </div>
    );
  }

  return (
    <div className="min-h-full">
      {/* ── Topbar ──────────────────────────────────────────────────────────── */}
      <div className="flex gap-3 items-end mb-6">
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <Link href="/admin/promotions" className="font-ui text-[13px] text-olive-ui hover:text-gray-900 transition">
              Promotions
            </Link>
            <span className="text-olive-ui"><IconChevRight /></span>
            <span className="font-ui text-[13px] text-olive-ui">Edit discount code</span>
          </div>
          <h1 className="font-display text-[32px] font-normal text-gray-900 tracking-tight leading-tight">
            {code || "Edit discount code"}
          </h1>
        </div>
        <div className="flex gap-2 items-center shrink-0">
          {saveError && <p className="font-ui text-xs text-danger">{saveError}</p>}
          <button
            type="button"
            onClick={() => router.push("/admin/promotions")}
            className="font-ui text-sm font-normal px-[18px] py-2.5 rounded-pill text-gray-900 hover:bg-sunken transition"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="font-ui text-sm font-normal bg-ink text-cream px-[18px] py-2.5 rounded-pill hover:opacity-90 transition disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────────────────── */}
      <div className="flex gap-4 items-start">

        {/* ── Left column ─────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">

          {/* 1 — Code */}
          <SectionCard>
            <SectionHead n={1} title="Code" sub="The code customers enter at checkout. Cannot be changed." />
            <TextInput label="Discount code" value={code} disabled />
          </SectionCard>

          {/* 2 — Value */}
          <SectionCard>
            <SectionHead n={2} title="Value" />
            <div className="bg-sunken rounded-pill p-1 flex gap-0.5 self-start">
              {(["Percentage", "FixedAmount", "FreeSeat"] as ValueType[]).map(vt => {
                const labels: Record<ValueType, string> = {
                  Percentage: "Percentage", FixedAmount: "Fixed amount", FreeSeat: "Free seat",
                };
                return (
                  <button
                    key={vt}
                    type="button"
                    onClick={() => setValueType(vt)}
                    className={`font-ui text-[13px] font-normal px-4 py-2 rounded-pill transition-all ${
                      valueType === vt ? "bg-white text-gray-900 shadow-sm" : "text-olive-ui hover:text-gray-900"
                    }`}
                  >
                    {labels[vt]}
                  </button>
                );
              })}
            </div>

            {valueType === "Percentage" && (
              <div className="flex gap-3 items-start">
                <TextInput label="Percentage off" value={pctOff} onChange={setPctOff} placeholder="10%" />
                <TextInput label="Cap the discount at" value={capAmount} onChange={setCapAmount} placeholder="5.000 KWD" helper="Optional" />
              </div>
            )}
            {valueType === "FixedAmount" && (
              <TextInput label="Amount off (KWD)" value={fixedAmount} onChange={setFixedAmount} placeholder="5.000" />
            )}
            {valueType === "FreeSeat" && (
              <p className="font-ui text-sm text-olive-ui">One seat per booking is free when this code is applied.</p>
            )}
          </SectionCard>

          {/* 3 — Applies to */}
          <SectionCard>
            <SectionHead n={3} title="Applies to" sub="Choose what the discount can be used on." />
            <div className="flex flex-wrap gap-2">
              {APPLIES_OPTS.map(opt => (
                <SelectableChip
                  key={opt.key}
                  label={opt.label}
                  selected={appliesTo.includes(opt.key)}
                  onClick={() => toggleApply(opt.key)}
                />
              ))}
            </div>

            {showSpecificWorkshops && (
              <div className="bg-page rounded-inner p-3 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <p className="font-ui text-sm font-normal text-gray-900 flex-1">Specific workshops</p>
                  <button
                    type="button"
                    onClick={openBrowse}
                    className="font-ui text-sm font-normal text-gray-900 px-[18px] py-2 rounded-pill flex items-center gap-2 hover:bg-sunken transition"
                  >
                    <IconBrowse />
                    Browse
                  </button>
                </div>
                {selectedWorkshopIds.size > 0 && (
                  <p className="font-ui text-xs text-brand">{selectedWorkshopIds.size} workshop{selectedWorkshopIds.size !== 1 ? "s" : ""} selected</p>
                )}
                {selectedWorkshopIds.size === 0 && (
                  <p className="font-ui text-xs text-olive-ui">Use Browse to pick specific workshops.</p>
                )}
              </div>
            )}
          </SectionCard>

          {/* 4 — Minimum requirement */}
          <SectionCard>
            <SectionHead n={4} title="Minimum requirement" />
            <div className="flex flex-col gap-2">
              <RadioRow label="No minimum" checked={minReq === "none"} onClick={() => setMinReq("none")} />
              <RadioRow
                label="Minimum spend"
                sub={minReq === "spend" && minSpend ? `Cart must reach ${minSpend} KWD` : "Cart must reach a minimum amount"}
                checked={minReq === "spend"}
                onClick={() => setMinReq("spend")}
              />
              {minReq === "spend" && (
                <div className="pl-8">
                  <TextInput label="Minimum amount (KWD)" value={minSpend} onChange={setMinSpend} placeholder="15.000" />
                </div>
              )}
              <RadioRow
                label="Minimum seats"
                sub={minReq === "seats" && minSeats ? `Booking must include at least ${minSeats} seats` : "Booking must include a minimum number of seats"}
                checked={minReq === "seats"}
                onClick={() => setMinReq("seats")}
              />
              {minReq === "seats" && (
                <div className="pl-8">
                  <TextInput label="Minimum seats" value={minSeats} onChange={setMinSeats} placeholder="2" />
                </div>
              )}
            </div>
          </SectionCard>

          {/* 5 — Who can use it */}
          <SectionCard>
            <SectionHead n={5} title="Who can use it" />
            <div className="flex flex-wrap gap-2">
              {WHO_OPTS.map(opt => (
                <SelectableChip
                  key={opt.key}
                  label={opt.label}
                  selected={whoCanUse.includes(opt.key)}
                  onClick={() => toggleWho(opt.key)}
                />
              ))}
            </div>
          </SectionCard>

          {/* 6 — Usage limits and stacking */}
          <SectionCard>
            <SectionHead n={6} title="Usage limits and stacking" />
            <ToggleRow
              label="Limit total uses"
              sub="Stop after a set number of redemptions"
              on={limitTotal}
              onChange={setLimitTotal}
            />
            {limitTotal && (
              <div className="pl-0">
                <TextInput label="Total uses allowed" value={totalLimit} onChange={setTotalLimit} placeholder="100" />
              </div>
            )}
            <ToggleRow
              label="One use per customer"
              sub="Checked by phone number and email"
              on={onePerCustomer}
              onChange={setOnePerCustomer}
            />
            <ToggleRow
              label="Combine with gift cards"
              sub="Customer can pay the rest with a gift card"
              on={combineGiftCards}
              onChange={setCombineGiftCards}
            />
            <ToggleRow
              label="Combine with other promotions"
              sub="Off by default to protect margin"
              on={combinePromos}
              onChange={setCombinePromos}
            />
          </SectionCard>

          {/* 7 — Active dates */}
          <SectionCard>
            <SectionHead n={7} title="Active dates" />
            <div className="flex gap-3 items-start">
              <TextInput label="Starts" value={startsAt} onChange={setStartsAt} placeholder="YYYY-MM-DD" />
              <TextInput label="Ends" value={endsAt} onChange={setEndsAt} placeholder="YYYY-MM-DD" helper="Leave empty to run until you stop it" />
            </div>
          </SectionCard>

          {/* 8 — Status */}
          <SectionCard>
            <SectionHead n={8} title="Status" sub="Toggle whether this code can be used right now." />
            <ToggleRow
              label="Active"
              sub={isActive ? "Customers can use this code at checkout" : "Code is paused — customers cannot use it"}
              on={isActive}
              onChange={setIsActive}
            />
          </SectionCard>

        </div>

        {/* ── Right sidebar ────────────────────────────────────────────────── */}
        <div className="w-[380px] shrink-0 flex flex-col gap-4">

          {/* Summary card */}
          <div className="bg-ink rounded-panel p-6 flex flex-col gap-4">
            <p className="font-ui text-[11px] font-normal uppercase tracking-[0.4em] text-cream/60">Summary</p>
            <p className="font-display text-[32px] font-normal text-cream tracking-tight leading-tight break-all">
              {code || <span className="opacity-30">CODE</span>}
            </p>

            {summaryBullets.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {summaryBullets.map((b, i) => (
                  <SummaryBullet key={i}>{b}</SummaryBullet>
                ))}
              </div>
            ) : (
              <p className="font-ui text-[13px] text-cream/40">Fill in the form to see a summary.</p>
            )}

            {/* Checkout preview */}
            <div className="bg-white/[0.06] rounded-inner p-4 flex flex-col gap-2 mt-1">
              <p className="font-ui text-xs text-cream/60">At checkout</p>
              <div className="flex items-start gap-2 font-ui text-[13px] text-cream">
                <p className="flex-1 min-w-0">Canvas painting × 2</p>
                <p className="shrink-0">24.000</p>
              </div>
              <div className="flex items-start gap-2 font-ui text-[13px] text-accent">
                <p className="flex-1 min-w-0">{code || "CODE"}</p>
                <p className="shrink-0">
                  {valueType === "Percentage" && pctOff
                    ? `−${((24 * parseFloat(pctOff || "0")) / 100).toFixed(3)}`
                    : valueType === "FixedAmount" && fixedAmount
                    ? `−${parseFloat(fixedAmount).toFixed(3)}`
                    : "−0.000"}
                </p>
              </div>
              <div className="border-t border-white/10 pt-2 flex items-start gap-2 font-ui text-sm font-normal text-cream">
                <p className="flex-1 min-w-0">Total</p>
                <p className="shrink-0">
                  {valueType === "Percentage" && pctOff
                    ? `${(24 - (24 * parseFloat(pctOff || "0")) / 100).toFixed(3)} KWD`
                    : valueType === "FixedAmount" && fixedAmount
                    ? `${(24 - parseFloat(fixedAmount || "0")).toFixed(3)} KWD`
                    : "24.000 KWD"}
                </p>
              </div>
            </div>
          </div>

          {/* Performance card */}
          <div className="bg-white rounded-card shadow-sm p-6 flex flex-col gap-3">
            <div>
              <p className="font-display text-lg font-normal text-gray-900 tracking-tight">Performance</p>
              <p className="font-ui text-[13px] text-olive-ui">Live usage stats for this code</p>
            </div>
            <div className="flex gap-2">
              {[
                { val: "—", label: "Uses" },
                { val: "—", label: "KWD sales" },
                { val: "—", label: "KWD given" },
              ].map(s => (
                <div key={s.label} className="bg-page rounded-inner px-3 py-2.5 flex flex-col gap-0.5 flex-1 min-w-0">
                  <p className="font-display text-lg font-normal text-gray-900 tracking-tight">{s.val}</p>
                  <p className="font-ui text-xs text-olive-ui">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {browseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/30" onClick={() => setBrowseOpen(false)} />
          <div className="relative bg-white rounded-card border border-black/5 shadow-xl w-full max-w-md p-6 flex flex-col gap-4">
            <h2 className="font-display text-lg font-normal text-gray-900">Select workshops</h2>
            {workshopListLoading ? (
              <p className="font-ui text-sm text-olive-ui py-6 text-center">Loading…</p>
            ) : workshopList.length === 0 ? (
              <p className="font-ui text-sm text-olive-ui py-6 text-center">No workshops found.</p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-black/5">
                {workshopList.map(w => (
                  <label key={w.id} className="flex items-center gap-3 py-3 cursor-pointer hover:bg-sunken/50 px-1 rounded transition">
                    <input type="checkbox" checked={selectedWorkshopIds.has(w.id)}
                      onChange={() => toggleWorkshop(w.id)}
                      className="w-4 h-4 accent-accent" />
                    <span className="font-ui text-sm text-gray-900">{w.title}</span>
                  </label>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-3 pt-1">
              <button onClick={() => setBrowseOpen(false)}
                className="font-ui text-sm font-normal px-4 py-2 rounded-tight border border-black/10 hover:bg-sunken transition">
                Cancel
              </button>
              <button onClick={() => setBrowseOpen(false)}
                className="font-ui text-sm font-normal px-4 py-2 rounded-tight text-white bg-ink hover:opacity-90 transition">
                Done ({selectedWorkshopIds.size} selected)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
