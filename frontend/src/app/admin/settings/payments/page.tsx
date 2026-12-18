"use client";
import { useState } from "react";

const METHOD_ICONS: Record<string, React.ReactNode> = {
  card: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="4" width="18" height="13" rx="2" /><path d="M1 8h18" /><path d="M5 12h2M9 12h6" />
    </svg>
  ),
  link: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7.5 12.5l5-5" /><path d="M8.5 7.5H5a3.5 3.5 0 0 0 0 7h3.5" /><path d="M11.5 12.5H15a3.5 3.5 0 0 0 0-7h-3.5" />
    </svg>
  ),
  knet: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="8" /><path d="M6 10h8M10 6l4 4-4 4" />
    </svg>
  ),
};

const PAYMENT_METHODS = [
  { id: "card", label: "Card",         desc: "Visa and Mastercard — processed via UPayments",          defaultOn: true,  locked: true  },
  { id: "knet", label: "KNET",         desc: "Kuwaiti debit network — processed via UPayments",         defaultOn: true,  locked: true  },
  { id: "link", label: "Payment Link", desc: "Generate a shareable payment URL to send to customers",   defaultOn: true,  locked: false },
];

export default function PaymentsSettingsPage() {
  const [methods, setMethods] = useState<Record<string, boolean>>(
    Object.fromEntries(PAYMENT_METHODS.map(m => [m.id, m.defaultOn]))
  );

  const isSandbox = true;

  return (
    <div className="p-6 max-w-2xl">
      <p className="font-ui text-xs text-olive-ui mb-0.5 tracking-wide">Settings › Payments</p>
      <h1 className="font-display text-2xl font-normal text-brand leading-tight">Payments</h1>
      <p className="font-ui text-sm text-olive-ui mt-1 mb-8">Payment gateway configuration and accepted methods.</p>

      <section className="mb-6">
        <h2 className="font-ui text-xs font-normal uppercase tracking-widest text-olive-ui mb-3">Gateway</h2>
        <div className="bg-white rounded-card border border-black/[0.07] p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-inner bg-sunken flex items-center justify-center shrink-0">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-olive-ui">
              <rect x="1" y="4" width="18" height="13" rx="2" /><path d="M1 8h18" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-ui font-normal text-sm text-ink">UPayments</p>
            <p className="font-ui text-xs text-olive-ui mt-0.5">
              {isSandbox ? "Connected · Sandbox mode — switch to Live in appsettings to go live" : "Connected · Live mode"}
            </p>
          </div>
          <span className={`shrink-0 font-ui text-xs font-normal px-2.5 py-1 rounded-pill ${
            isSandbox ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-green-50 text-green-700 border border-green-200"
          }`}>
            {isSandbox ? "Sandbox" : "Live"}
          </span>
        </div>
      </section>

      <section>
        <h2 className="font-ui text-xs font-normal uppercase tracking-widest text-olive-ui mb-3">Payment methods</h2>
        <div className="bg-white rounded-card border border-black/[0.07] divide-y divide-black/[0.05]">
          {PAYMENT_METHODS.map(m => (
            <div key={m.id} className="flex items-center gap-4 px-5 py-4">
              <div className="w-9 h-9 rounded-inner bg-sunken flex items-center justify-center shrink-0 text-olive-ui">
                {METHOD_ICONS[m.id]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-ui font-normal text-sm text-ink">{m.label}</p>
                <p className="font-ui text-xs text-olive-ui mt-0.5">{m.desc}</p>
              </div>
              {m.locked ? (
                <span className="shrink-0 font-ui text-xs text-olive-ui">Always on</span>
              ) : (
                <button type="button" onClick={() => setMethods(prev => ({ ...prev, [m.id]: !prev[m.id] }))}
                  className={`shrink-0 relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${methods[m.id] ? "bg-brand" : "bg-black/20"}`}>
                  <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${methods[m.id] ? "translate-x-4" : "translate-x-0.5"}`} />
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="font-ui text-xs text-olive-ui mt-3">
          Card and KNET methods are always active — they are managed in your UPayments dashboard.
        </p>
      </section>
    </div>
  );
}
