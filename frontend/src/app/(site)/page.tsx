import Link from "next/link";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";
import Image from "next/image";

type Workshop = {
  id: number; title: string; description: string | null;
  imageKey: string | null; price: number; durationMinutes: number;
  isFeatured: boolean; upcomingSessions: number;
};

async function getFeatured(): Promise<Workshop[]> {
  try {
    const all = await api.get<Workshop[]>("/api/workshops", { revalidate: 60 });
    return all.filter((w) => w.isFeatured).slice(0, 3);
  } catch { return []; }
}

export default async function HomePage() {
  const featured = await getFeatured();

  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 pt-24 pb-20">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-muted)] mb-6">
          Creative Studio
        </p>
        <h1 className="font-display text-5xl md:text-7xl leading-tight max-w-3xl mb-8">
          Where creativity finds its space
        </h1>
        <p className="text-lg text-[var(--color-text-muted)] max-w-xl mb-10">
          Workshops, art supplies, and private events — all under one roof.
        </p>
        <div className="flex gap-4">
          <Link href="/workshops" className="px-6 py-3 bg-[var(--color-text)] text-[var(--color-background)] text-sm hover:opacity-80 transition-opacity">
            Browse Workshops
          </Link>
          <Link href="/private-events" className="px-6 py-3 border border-[var(--color-border)] text-sm hover:bg-[var(--color-surface)] transition-colors">
            Private Events
          </Link>
        </div>
      </section>

      {/* Featured workshops */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 pb-24">
          <div className="flex justify-between items-baseline mb-8">
            <h2 className="font-display text-3xl">Featured Workshops</h2>
            <Link href="/workshops" className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
              View all →
            </Link>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {featured.map((w) => {
              const img = mediaUrl(w.imageKey);
              return (
                <Link key={w.id} href={`/workshops/${w.id}`} className="group block border border-[var(--color-border)] hover:border-[var(--color-canvas-400)] transition-colors">
                  <div className="aspect-[4/3] bg-[var(--color-surface)] overflow-hidden">
                    {img && (
                      <Image src={img} alt={w.title} width={0} height={0} sizes="400px"
                        className="w-full h-auto group-hover:scale-105 transition-transform duration-500" />
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-xl mb-1">{w.title}</h3>
                    <p className="text-sm text-[var(--color-text-muted)] mb-3 line-clamp-2">{w.description}</p>
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-medium">{w.price.toFixed(3)} KWD</span>
                      <span className="text-[var(--color-text-muted)]">{w.durationMinutes} min</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* CTA strip */}
      <section className="bg-[var(--color-canvas-900)] text-[var(--color-canvas-50)]">
        <div className="max-w-7xl mx-auto px-6 py-20 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <h2 className="font-display text-3xl md:text-4xl mb-3">Planning a team event?</h2>
            <p className="text-[var(--color-canvas-400)]">
              Private workshops and corporate packages tailored to your group.
            </p>
          </div>
          <Link href="/private-events" className="shrink-0 px-6 py-3 bg-[var(--color-canvas-50)] text-[var(--color-canvas-900)] text-sm hover:opacity-90 transition-opacity">
            Enquire Now
          </Link>
        </div>
      </section>
    </>
  );
}
