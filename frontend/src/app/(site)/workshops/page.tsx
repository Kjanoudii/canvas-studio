import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";
import Image from "next/image";
import Link from "next/link";

type Workshop = {
  id: number; title: string; description: string | null;
  imageKey: string | null; price: number; durationMinutes: number;
  isFeatured: boolean; upcomingSessions: number;
  instructor: { id: number; name: string; imageKey: string | null } | null;
};

async function getWorkshops(): Promise<Workshop[]> {
  try { return await api.get<Workshop[]>("/api/workshops", { revalidate: 60 }); }
  catch { return []; }
}

export const metadata = { title: "Workshops — Canvas Studio" };

export default async function WorkshopsPage() {
  const workshops = await getWorkshops();

  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      <h1 className="font-display text-5xl mb-4">Workshops</h1>
      <p className="text-[var(--color-text-muted)] mb-12 max-w-xl">
        Hands-on sessions led by practising artists. All skill levels welcome.
      </p>

      {workshops.length === 0 ? (
        <p className="text-[var(--color-text-muted)]">No workshops available right now. Check back soon.</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workshops.map((w) => {
            const img = mediaUrl(w.imageKey);
            return (
              <Link key={w.id} href={`/workshops/${w.id}`}
                className="group block border border-[var(--color-border)] hover:border-[var(--color-canvas-400)] transition-colors">
                <div className="aspect-[4/3] bg-[var(--color-surface)] overflow-hidden">
                  {img && (
                    <Image src={img} alt={w.title} width={0} height={0} sizes="420px"
                      className="w-full h-auto group-hover:scale-105 transition-transform duration-500" />
                  )}
                </div>
                <div className="p-5">
                  {w.instructor && (
                    <p className="text-xs text-[var(--color-text-muted)] mb-2">with {w.instructor.name}</p>
                  )}
                  <h2 className="font-display text-xl mb-2">{w.title}</h2>
                  <p className="text-sm text-[var(--color-text-muted)] line-clamp-2 mb-4">{w.description}</p>
                  <div className="flex justify-between items-center text-sm border-t border-[var(--color-border)] pt-4">
                    <span className="font-medium">{w.price.toFixed(3)} KWD</span>
                    <span className="text-[var(--color-text-muted)]">
                      {w.upcomingSessions > 0 ? `${w.upcomingSessions} session${w.upcomingSessions > 1 ? "s" : ""}` : "No upcoming sessions"}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
