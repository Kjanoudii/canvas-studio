import { api } from "@/lib/api";
import Badge from "@/components/ui/Badge";
import Link from "next/link";

type Order = {
  id: number; orderNumber: string; customerName: string; customerEmail: string;
  subtotal: number; discount: number; total: number;
  status: string; paymentStatus: string; createdAt: string; itemCount: number;
};

function statusVariant(s: string) {
  if (s === "Confirmed" || s === "Delivered" || s === "Paid") return "success";
  if (s === "Cancelled" || s === "Refunded") return "danger";
  if (s === "Processing" || s === "Shipped") return "warning";
  return "muted";
}

async function getOrders(): Promise<{ total: number; orders: Order[] }> {
  try { return await api.get("/api/orders?pageSize=100", { cache: "no-store" }); }
  catch { return { total: 0, orders: [] }; }
}

export const metadata = { title: "Orders — Admin" };

export default async function AdminOrdersPage() {
  const { total, orders } = await getOrders();

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="font-display text-3xl">Orders <span className="text-[var(--color-text-muted)] text-xl font-sans font-normal">({total})</span></h1>
      </div>

      <div className="border border-[var(--color-border)] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
            <tr>
              {["Order", "Customer", "Items", "Total", "Status", "Payment", "Date", ""].map((h) => (
                <th key={h} className="text-left px-4 py-3 font-medium text-[var(--color-text-muted)]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface)] transition-colors">
                <td className="px-4 py-3 font-mono text-xs">{o.orderNumber}</td>
                <td className="px-4 py-3">
                  <p className="font-medium">{o.customerName}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{o.customerEmail}</p>
                </td>
                <td className="px-4 py-3 text-center">{o.itemCount}</td>
                <td className="px-4 py-3 tabular-nums">{o.total.toFixed(3)} KWD</td>
                <td className="px-4 py-3"><Badge variant={statusVariant(o.status)}>{o.status}</Badge></td>
                <td className="px-4 py-3"><Badge variant={statusVariant(o.paymentStatus)}>{o.paymentStatus}</Badge></td>
                <td className="px-4 py-3 text-[var(--color-text-muted)] whitespace-nowrap text-xs">
                  {new Date(o.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </td>
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${o.id}`} className="text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
                    View →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && (
          <p className="text-sm text-[var(--color-text-muted)] px-4 py-8 text-center">No orders yet.</p>
        )}
      </div>
    </div>
  );
}
