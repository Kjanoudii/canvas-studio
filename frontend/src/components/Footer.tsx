import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] mt-24">
      <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-12">
        <div>
          <p className="font-display text-lg mb-3">Canvas Studio</p>
          <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
            A creative space for art workshops, supplies, and private events.
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-muted)] mb-4">Explore</p>
          <ul className="space-y-2 text-sm">
            {[
              { href: "/workshops", label: "Workshops" },
              { href: "/walk-ins", label: "Walk-ins" },
              { href: "/shop", label: "Shop" },
              { href: "/private-events", label: "Private Events" },
              { href: "/about", label: "About" },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-muted)] mb-4">Contact</p>
          <ul className="space-y-2 text-sm text-[var(--color-text-muted)]">
            <li>hello@canvasstudio.com</li>
            <li>+965 XXXX XXXX</li>
            <li>Kuwait City, Kuwait</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[var(--color-border)] px-6 py-4 max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <p className="text-xs text-[var(--color-text-muted)]">© {new Date().getFullYear()} Canvas Studio</p>
        <div className="flex items-center gap-4 text-xs text-[var(--color-text-muted)]">
          <Link href="/privacy" className="hover:text-[var(--color-text)] transition-colors">Privacy</Link>
          <Link href="/terms" className="hover:text-[var(--color-text)] transition-colors">Terms</Link>
          <Link href="/admin" className="hover:text-[var(--color-text)] transition-colors">Admin</Link>
        </div>
      </div>
    </footer>
  );
}
