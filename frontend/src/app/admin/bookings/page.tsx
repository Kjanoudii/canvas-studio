import { api } from "@/lib/api";
import Badge from "@/components/ui/Badge";

type Booking = {
  id: number; guestName: string; guestEmail: string; quantity: number;
  totalAmount: number; status: string; paymentStatus: string; createdAt: string;
  session: { id: number; startsAt: string; workshop: string };
};

function statusVariant(s: string) {
  if (s === "Confirmed" || s === "Attended") return "success";
  if (s === "Cancelled") return "danger";
  if (s === "Paid") return "success";
  return "warning";
}

async function getBookings(): Promise<{ total: number; bookings: Booking[] }> {
  try { return await api.get("/api/bookings?pageSize=100", { cache: "no-store" }); }
  catch { return { total: 0, bookings: [] }; }
}

export const metadata = { title: "Bookings — Admin" };

export default async function AdminBookingsPage() {
  const { total, bookings } = await getBookings();

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="font-display text-3xl">Bookings <span className="text-[var(--color-text-muted)] text-xl font-sans font-normal">({total})</span></h1>
      </div>

      <div className="border border-[var(--color-border)] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
            <tr>
              {["Guest", "Workshop", "Date", "Qty", "Total", "Status", "Payment"].map((h) => (
                <th key={h} className="text-left px-4 py-3 font-medium text-[var(--color-text-muted)]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface)] transition-colors">
                <td className="px-4 py-3">
                  <p className="font-medium">{b.guestName}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{b.guestEmail}</p>
                </td>
                <td className="px-4 py-3">{b.session.workshop}</td>
                <td className="px-4 py-3 text-[var(--color-text-muted)] whitespace-nowrap">
                  {new Date(b.session.startsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </td>
                <td className="px-4 py-3 tabular-nums text-center">{b.quantity}</td>
                <td className="px-4 py-3 tabular-nums">{b.totalAmount.toFixed(3)} KWD</td>
                <td className="px-4 py-3"><Badge variant={statusVariant(b.status)}>{b.status}</Badge></td>
                <td className="px-4 py-3"><Badge variant={statusVariant(b.paymentStatus)}>{b.paymentStatus}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
        {bookings.length === 0 && (
          <p className="text-sm text-[var(--color-text-muted)] px-4 py-8 text-center">No bookings yet.</p>
        )}
      </div>
    </div>
  );
}
