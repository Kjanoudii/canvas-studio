"use client";
import { useState } from "react";

export default function FaqItem({ q, a, defaultOpen = false }: { q: string; a: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="mb-4">
      <button
        onClick={() => setOpen(o => !o)}
        className={`w-full flex items-start justify-between gap-6 px-7 py-6 text-left transition-colors ${
          open ? "bg-[var(--color-text-muted)] text-white" : "bg-[var(--color-accent)] text-white hover:opacity-90"
        }`}
      >
        <span className="font-display font-normal uppercase leading-tight" style={{ fontSize: "clamp(1.1rem, 1.8vw, 1.45rem)" }}>
          {q}
        </span>
        <span className="shrink-0 font-light mt-0.5" style={{ fontSize: "clamp(1.6rem, 2.5vw, 2rem)" }}>{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="bg-white border-x border-b border-dashed border-black/20 px-7 py-6">
          <p className="font-sans text-gray-700 leading-relaxed" style={{ fontSize: "clamp(1rem, 1.4vw, 1.2rem)" }}>{a}</p>
        </div>
      )}
    </div>
  );
}
