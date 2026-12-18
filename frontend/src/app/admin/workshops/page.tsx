import { api } from "@/lib/api";
import Link from "next/link";
import Badge from "@/components/ui/Badge";

type Workshop = {
  id: number; title: string; price: number; isActive: boolean;
  isFeatured: boolean; sessionsCount: number; upcomingSessions: number;
  instructor: { id: number; name: string } | null;
};

async function getWorkshops(): Promise<Workshop[]> {
  try { return await api.get<Workshop[]>("/api/workshops/admin", { cache: "no-store" }); }
  catch { return []; }
}

export const metadata = { title: "Workshops — Admin" };

export default async function AdminWorkshopsPage() {
  const workshops = await getWorkshops();

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="font-display text-3xl">Workshops</h1>
        <Link href="/admin/workshops/new"
          className="px-4 py-2 bg-[var(--color-text)] text-[var(--color-background)] text-sm hover:opacity-80 transition-opacity">
          + Add Workshop
        </Link>
      </div>

      <div className="border border-[var(--color-border)] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
            <tr>
              {["Title", "Instructor", "Price", "Sessions", "Status", ""].map((h) => (
                <th key={h} className="text-left px-4 py-3 font-medium text-[var(--color-text-muted)]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {workshops.map((w) => (
              <tr key={w.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface)] transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {w.isFeatured && <Badge variant="warning">Featured</Badge>}
                    <span className="font-medium">{w.title}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-[var(--color-text-muted)]">{w.instructor?.name ?? "—"}</td>
                <td className="px-4 py-3 tabular-nums">{w.price.toFixed(3)} KWD</td>
                <td className="px-4 py-3 text-[var(--color-text-muted)]">
                  {w.upcomingSessions} upcoming / {w.sessionsCount} total
                </td>
                <td className="px-4 py-3">
                  <Badge variant={w.isActive ? "success" : "muted"}>{w.isActive ? "Active" : "Hidden"}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/admin/workshops/${w.id}`} className="text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
                    Edit →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {workshops.length === 0 && (
          <p className="text-sm text-[var(--color-text-muted)] px-4 py-8 text-center">No workshops yet.</p>
        )}
      </div>
    </div>
  );
}
