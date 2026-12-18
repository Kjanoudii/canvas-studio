import { api } from "@/lib/api";
import Badge from "@/components/ui/Badge";

type GiftCard = {
  id: number; code: string; initialBalance: number; balance: number;
  status: string; createdAt: string; expiresAt: string | null;
};

async function getCards(): Promise<GiftCard[]> {
  try { return await api.get<GiftCard[]>("/api/gift-cards", { cache: "no-store" }); }
  catch { return []; }
}

export const metadata = { title: "Gift Cards — Admin" };

export default async function AdminGiftCardsPage() {
  const cards = await getCards();

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="font-display text-3xl">Gift Cards</h1>
      </div>

      <div className="border border-[var(--color-border)] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
            <tr>
              {["Code", "Initial", "Balance", "Status", "Expires", "Issued"].map((h) => (
                <th key={h} className="text-left px-4 py-3 font-medium text-[var(--color-text-muted)]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cards.map((c) => (
              <tr key={c.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface)] transition-colors">
                <td className="px-4 py-3 font-mono text-xs">{c.code}</td>
                <td className="px-4 py-3 tabular-nums">{c.initialBalance.toFixed(3)} KWD</td>
                <td className="px-4 py-3 tabular-nums font-medium">{c.balance.toFixed(3)} KWD</td>
                <td className="px-4 py-3">
                  <Badge variant={c.status === "Active" ? "success" : c.status === "Redeemed" ? "muted" : "danger"}>
                    {c.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-[var(--color-text-muted)]">
                  {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-GB") : "No expiry"}
                </td>
                <td className="px-4 py-3 text-[var(--color-text-muted)]">
                  {new Date(c.createdAt).toLocaleDateString("en-GB")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {cards.length === 0 && (
          <p className="text-sm text-[var(--color-text-muted)] px-4 py-8 text-center">No gift cards yet.</p>
        )}
      </div>
    </div>
  );
}
