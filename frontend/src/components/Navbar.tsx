"use client";

import Link from "next/link";
import { useState } from "react";

const links = [
  { href: "/workshops", label: "Workshops" },
  { href: "/walk-ins", label: "Walk-ins" },
  { href: "/shop", label: "Shop" },
  { href: "/private-events", label: "Private Events" },
  { href: "/about", label: "About" },
  { href: "/collaborate", label: "Collaborate" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[var(--color-background)] border-b border-[var(--color-border)]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="font-display text-xl tracking-wide text-[var(--color-text)]">
          Canvas Studio
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/account"
            className="text-sm px-4 py-2 bg-[var(--color-text)] text-[var(--color-background)] hover:opacity-80 transition-opacity"
          >
            Account
          </Link>
        </nav>

        {/* Mobile toggle */}
        <button
          className="md:hidden text-[var(--color-text)]"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          <span className="text-2xl">{open ? "✕" : "☰"}</span>
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-[var(--color-border)] bg-[var(--color-background)]">
          <nav className="flex flex-col px-6 py-4 gap-4">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                onClick={() => setOpen(false)}
              >
                {l.label}
              </Link>
            ))}
            <Link href="/account" className="text-sm font-medium text-[var(--color-text)]" onClick={() => setOpen(false)}>
              Account
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
