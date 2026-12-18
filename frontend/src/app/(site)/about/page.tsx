import { api } from "@/lib/api";

type Instructor = { id: number; name: string; bio: string | null; imageKey: string | null };

async function getInstructors(): Promise<Instructor[]> {
  try { return await api.get<Instructor[]>("/api/instructors", { revalidate: 300 }); }
  catch { return []; }
}

export const metadata = { title: "About — Canvas Studio" };

export default async function AboutPage() {
  const instructors = await getInstructors();

  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      <div className="max-w-2xl mb-20">
        <h1 className="font-display text-5xl mb-6">About Canvas Studio</h1>
        <p className="text-lg text-[var(--color-text-muted)] leading-relaxed mb-4">
          Canvas Studio is a creative space built for artists, hobbyists, and curious minds.
          We believe art is for everyone — not just professionals.
        </p>
        <p className="text-[var(--color-text-muted)] leading-relaxed">
          Since opening our doors, we've run hundreds of workshops, hosted private team events,
          and stocked the supplies that our community keeps coming back for.
        </p>
      </div>

      {instructors.length > 0 && (
        <div>
          <h2 className="font-display text-3xl mb-8">Our Instructors</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {instructors.map((i) => (
              <div key={i.id} className="border border-[var(--color-border)] p-6">
                <h3 className="font-display text-xl mb-2">{i.name}</h3>
                {i.bio && <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">{i.bio}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
