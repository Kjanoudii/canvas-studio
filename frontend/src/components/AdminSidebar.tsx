"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { section: "Overview", items: [{ href: "/admin", label: "Dashboard" }] },
  {
    section: "Workshops",
    items: [
      { href: "/admin/workshops", label: "Workshops" },
      { href: "/admin/sessions", label: "Sessions" },
      { href: "/admin/bookings", label: "Bookings" },
      { href: "/admin/instructors", label: "Instructors" },
    ],
  },
  {
    section: "Shop",
    items: [
      { href: "/admin/products", label: "Products" },
      { href: "/admin/categories", label: "Categories" },
      { href: "/admin/orders", label: "Orders" },
      { href: "/admin/gift-cards", label: "Gift Cards" },
      { href: "/admin/discount-codes", label: "Discount Codes" },
    ],
  },
  {
    section: "Events",
    items: [
      { href: "/admin/private-events", label: "Private Events" },
      { href: "/admin/private-event-packages", label: "Packages" },
      { href: "/admin/walk-in", label: "Walk-in Revenue" },
    ],
  },
  {
    section: "CMS",
    items: [
      { href: "/admin/content", label: "Content Blocks" },
      { href: "/admin/inquiries", label: "Inquiries" },
      { href: "/admin/newsletter", label: "Newsletter" },
    ],
  },
  {
    section: "System",
    items: [
      { href: "/admin/team", label: "Team" },
      { href: "/admin/audit-log", label: "Audit Log" },
    ],
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] min-h-screen flex flex-col">
      <div className="h-14 flex items-center px-5 border-b border-[var(--color-border)]">
        <Link href="/admin" className="font-display text-base tracking-wide">
          Canvas Studio
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        {nav.map((group) => (
          <div key={group.section} className="mb-5">
            <p className="text-[10px] uppercase tracking-widest text-[var(--color-text-muted)] px-2 mb-1">
              {group.section}
            </p>
            {group.items.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block text-sm px-2 py-1.5 rounded transition-colors ${
                    active
                      ? "bg-[var(--color-canvas-200)] text-[var(--color-text)] font-medium"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-canvas-100)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-[var(--color-border)]">
        <Link href="/" className="block text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] px-2 py-1.5">
          ← Back to site
        </Link>
      </div>
    </aside>
  );
}
