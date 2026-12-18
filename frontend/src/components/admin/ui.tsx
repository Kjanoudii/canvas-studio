"use client";
import { useEffect, useRef, useState } from "react";

// ─── Page header ─────────────────────────────────────────────────────────────

export function PageHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-7">
      <h1 className="font-display text-2xl font-normal text-gray-900">{title}</h1>
      {action}
    </div>
  );
}

// ─── Stat card ───────────────────────────────────────────────────────────────

export function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-white rounded-card border border-black/5 p-5 flex flex-col gap-1">
      <p className="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-olive-ui">{label}</p>
      <p className="font-display text-3xl font-normal text-gray-900">{value}</p>
      {sub && <p className="font-ui text-xs text-gray-400">{sub}</p>}
    </div>
  );
}

// ─── Badge ───────────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  // Workshop / content status
  Published:      { bg: "rgba(63,103,100,0.1)",   text: "var(--color-brand)" },
  Draft:          { bg: "rgba(201,142,20,0.1)",    text: "var(--color-warning)" },
  Active:         { bg: "rgba(63,103,100,0.1)",    text: "var(--color-brand)" },
  Inactive:       { bg: "rgba(94,92,62,0.1)",      text: "var(--color-ink)" },
  Archived:       { bg: "rgba(94,92,62,0.1)",      text: "var(--color-ink)" },
  // Booking status
  Confirmed:      { bg: "rgba(63,103,100,0.1)",    text: "var(--color-brand)" },
  Pending:        { bg: "rgba(201,142,20,0.1)",    text: "var(--color-warning)" },
  Cancelled:      { bg: "rgba(179,38,30,0.1)",     text: "var(--color-danger)" },
  Rescheduled:    { bg: "rgba(63,103,100,0.08)",   text: "var(--color-brand)" },
  NoShow:         { bg: "rgba(94,92,62,0.08)",     text: "var(--color-ink)" },
  // Session status
  Scheduled:      { bg: "rgba(63,103,100,0.1)",    text: "var(--color-brand)" },
  Completed:      { bg: "rgba(94,92,62,0.08)",     text: "var(--color-ink)" },
  // Events / inquiries
  Approved:       { bg: "rgba(63,103,100,0.1)",    text: "var(--color-brand)" },
  Rejected:       { bg: "rgba(179,38,30,0.1)",     text: "var(--color-danger)" },
  New:            { bg: "rgba(201,142,20,0.1)",    text: "var(--color-warning)" },
  InProgress:     { bg: "rgba(63,103,100,0.08)",   text: "var(--color-brand)" },
  Quoted:         { bg: "rgba(180,94,61,0.1)",     text: "var(--color-accent)" },
  Closed:         { bg: "rgba(94,92,62,0.08)",     text: "var(--color-ink)" },
  // Orders
  Processing:     { bg: "rgba(201,142,20,0.1)",    text: "var(--color-warning)" },
  ReadyForPickup: { bg: "rgba(63,103,100,0.1)",    text: "var(--color-brand)" },
  Shipped:        { bg: "rgba(63,103,100,0.08)",   text: "var(--color-brand)" },
  Delivered:      { bg: "rgba(63,103,100,0.1)",    text: "var(--color-brand)" },
  Paid:           { bg: "rgba(63,103,100,0.1)",    text: "var(--color-brand)" },
  // Artwork
  Notified:       { bg: "rgba(201,142,20,0.1)",    text: "var(--color-warning)" },
  Collected:      { bg: "rgba(63,103,100,0.1)",    text: "var(--color-brand)" },
  Disposed:       { bg: "rgba(94,92,62,0.08)",     text: "var(--color-ink)" },
};

export function Badge({ status }: { status: string }) {
  const colors = STATUS_COLORS[status] ?? { bg: "rgba(94,92,62,0.08)", text: "var(--color-ink)" };
  return (
    <span className="font-ui inline-flex items-center px-2.5 py-0.5 rounded-pill text-xs font-normal"
      style={{ backgroundColor: colors.bg, color: colors.text }}>
      {status}
    </span>
  );
}

// ─── Button ──────────────────────────────────────────────────────────────────

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
}

export function Button({ variant = "primary", size = "md", className = "", ...props }: ButtonProps) {
  const sizeCls = size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm";
  const variantCls: Record<ButtonVariant, string> = {
    primary:   "bg-accent text-white hover:opacity-90",
    secondary: "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50",
    danger:    "bg-danger text-white hover:opacity-90",
    ghost:     "bg-transparent text-gray-500 hover:bg-black/5 hover:text-gray-900",
  };
  return (
    <button
      {...props}
      className={`font-ui rounded-tight font-normal transition-all disabled:opacity-50 ${sizeCls} ${variantCls[variant]} ${className}`}
    />
  );
}

// ─── Modal ───────────────────────────────────────────────────────────────────

export function Modal({ title, onClose, children, wide }: {
  title: string; onClose: () => void; children: React.ReactNode; wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className={`bg-white rounded-card shadow-2xl w-full ${wide ? "max-w-2xl" : "max-w-lg"} max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/5">
          <h2 className="font-display font-normal text-gray-900 text-base">{title}</h2>
          <button onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition w-7 h-7 flex items-center justify-center rounded-full hover:bg-black/5">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M1 1l12 12M13 1L1 13" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

// ─── Form field ──────────────────────────────────────────────────────────────

export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="font-ui block text-[11px] font-normal uppercase tracking-[0.08em] text-brand">{label}</label>
      {children}
      {error && <p className="font-ui text-xs text-danger">{error}</p>}
    </div>
  );
}

export const inputCls =
  "w-full bg-sunken rounded-tight px-3 py-2.5 text-sm font-ui text-gray-900 placeholder-gray-400 border-0 focus:outline-none focus:ring-2 focus:ring-accent/40 transition";
export const selectCls = inputCls;
export const textareaCls = inputCls + " resize-none";

// ─── Table ───────────────────────────────────────────────────────────────────

export function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-card border border-black/5 shadow-sm">
      <table className="min-w-full divide-y divide-black/5">
        <thead className="bg-sunken">
          <tr>
            {headers.map(h => (
              <th key={h} className="px-4 py-3 text-left font-ui text-[11px] font-normal text-brand uppercase tracking-[0.08em] whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-black/5">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 font-ui text-sm text-gray-700 ${className}`}>{children}</td>;
}

// ─── Empty state ─────────────────────────────────────────────────────────────

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-20">
      <div className="w-12 h-12 rounded-full bg-sunken flex items-center justify-center mx-auto mb-3">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-olive-ui">
          <circle cx="10" cy="10" r="8" /><path d="M10 6v4M10 14h.01" />
        </svg>
      </div>
      <p className="font-ui text-sm text-gray-400">{message}</p>
    </div>
  );
}

// ─── Error message ───────────────────────────────────────────────────────────

export function ErrorMsg({ message }: { message: string }) {
  return (
    <div className="bg-danger/[0.07] rounded-tight px-4 py-3 font-ui text-sm text-danger border border-danger/20">
      {message}
    </div>
  );
}

// ─── Spinner ─────────────────────────────────────────────────────────────────

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="w-7 h-7 border-2 rounded-full animate-spin border-accent border-t-transparent" />
    </div>
  );
}

// ─── Confirm dialog ──────────────────────────────────────────────────────────

export function ConfirmDialog({ message, onConfirm, onCancel }: {
  message: string; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-card shadow-2xl w-full max-w-sm p-6">
        <p className="font-ui text-sm text-gray-700 mb-6 leading-relaxed">{message}</p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" size="sm" onClick={onCancel}>Cancel</Button>
          <Button variant="danger" size="sm" onClick={onConfirm}>Confirm</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Filter select ───────────────────────────────────────────────────────────

interface FilterSelectOption { label: string; value: string }

export function FilterSelect({ value, onChange, options }: {
  value: string; onChange: (v: string) => void; options: FilterSelectOption[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = options.find(o => o.value === value) ?? options[0];

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(o => !o)}
        className="font-ui flex items-center gap-2 px-3 py-2 text-sm rounded-tight bg-sunken text-gray-700 hover:bg-sunken/80 transition min-w-[120px] justify-between">
        <span>{current.label}</span>
        <svg className={`w-3.5 h-3.5 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 mt-1.5 w-44 bg-white border border-black/5 rounded-inner shadow-lg py-1 z-30">
          {options.map(o => (
            <button key={o.value} type="button" onClick={() => { onChange(o.value); setOpen(false); }}
              className="font-ui flex items-center justify-between w-full px-4 py-2 text-sm text-left transition hover:bg-sunken/60"
              style={{ color: o.value === value ? "var(--color-accent)" : "#374151", fontWeight: o.value === value ? 500 : 400 }}>
              {o.label}
              {o.value === value && (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── No access ───────────────────────────────────────────────────────────────

export function NoAccess({ section, role }: { section: string; role?: string }) {
  return (
    <div className="bg-white rounded-card shadow-sm w-full flex-1 flex flex-col items-center justify-center gap-4 p-12 min-h-[480px]">
      <div className="bg-accent/10 rounded-pill p-5 flex items-center justify-center">
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-accent">
          <rect x="6" y="14" width="20" height="14" rx="3"/>
          <path d="M10 14V10a6 6 0 0 1 12 0v4"/>
          <circle cx="16" cy="21" r="2" fill="currentColor" stroke="none"/>
        </svg>
      </div>
      <p className="font-display font-normal text-2xl text-gray-900 tracking-tight text-center">
        {section} {role ? `${role.toLowerCase() !== section.toLowerCase() ? "are" : "is"} not part of your role` : "access denied"}
      </p>
      <p className="font-ui text-sm text-olive-ui text-center max-w-[440px] leading-relaxed">
        {role ? `Your role is ${role}. Ask an admin if you need access to this section, and they can turn it on for you.` : "You don't have permission to view this section."}
      </p>
      <div className="flex items-center gap-2 mt-1">
        <button
          onClick={() => window.history.back()}
          className="font-ui text-sm font-normal bg-white text-gray-900 border border-black/10 rounded-pill px-[18px] py-[10px] flex items-center gap-2 hover:bg-sunken transition">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4L6 9l5 5"/>
          </svg>
          Go back
        </button>
      </div>
    </div>
  );
}

// ─── useAsync hook ───────────────────────────────────────────────────────────

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData]       = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  function reload() {
    setLoading(true); setError(null);
    fn().then(setData).catch(e => setError(e.message)).finally(() => setLoading(false));
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { reload(); }, deps);

  return { data, loading, error, reload };
}
