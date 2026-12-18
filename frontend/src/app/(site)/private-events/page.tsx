import { api } from "@/lib/api";
import Link from "next/link";

type Package = {
  id: number; name: string; description: string | null; includes: string | null;
  startingPrice: number; minGuests: number; maxGuests: number;
};

async function getPackages(): Promise<Package[]> {
  try { return await api.get<Package[]>("/api/private-events/packages", { revalidate: 300 }); }
  catch { return []; }
}

export const metadata = { title: "Private Events — Canvas Studio" };

export default async function PrivateEventsPage() {
  const packages = await getPackages();

  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      <div className="max-w-2xl mb-16">
        <h1 className="font-display text-5xl mb-4">Private Events</h1>
        <p className="text-lg text-[var(--color-text-muted)] leading-relaxed">
          Book Canvas Studio exclusively for your team, birthday, hen party, or corporate event.
          We'll tailor the experience to your group.
        </p>
      </div>

      {packages.length > 0 && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {packages.map((p) => (
            <div key={p.id} className="border border-[var(--color-border)] p-6 flex flex-col">
              <h2 className="font-display text-2xl mb-2">{p.name}</h2>
              {p.description && <p className="text-sm text-[var(--color-text-muted)] mb-4">{p.description}</p>}
              {p.includes && (
                <ul className="text-sm text-[var(--color-text-muted)] space-y-1 mb-6 flex-1">
                  {p.includes.split("\n").map((line, i) => (
                    <li key={i} className="flex gap-2"><span>—</span>{line}</li>
                  ))}
                </ul>
              )}
              <div className="border-t border-[var(--color-border)] pt-4 flex justify-between items-center">
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Starting from</p>
                  <p className="font-display text-xl">{p.startingPrice.toFixed(3)} KWD</p>
                </div>
                <p className="text-xs text-[var(--color-text-muted)]">{p.minGuests}–{p.maxGuests} guests</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] p-8 max-w-xl">
        <h2 className="font-display text-2xl mb-2">Ready to book?</h2>
        <p className="text-sm text-[var(--color-text-muted)] mb-6">
          Fill in the enquiry form and we'll get back to you within 2 business days.
        </p>
        <Link href="/private-events/enquire"
          className="inline-block px-6 py-3 bg-[var(--color-text)] text-[var(--color-background)] text-sm hover:opacity-80 transition-opacity">
          Make an Enquiry
        </Link>
      </div>
    </div>
  );
}
