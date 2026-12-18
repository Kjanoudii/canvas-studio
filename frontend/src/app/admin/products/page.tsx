import { api } from "@/lib/api";
import Badge from "@/components/ui/Badge";
import Link from "next/link";

type Product = {
  id: number; name: string; slug: string; price: number; stock: number;
  isActive: boolean; isFeatured: boolean; isGiftCard: boolean;
  category: { name: string } | null;
};

async function getProducts(): Promise<Product[]> {
  try { return await api.get<Product[]>("/api/products", { cache: "no-store" }); }
  catch { return []; }
}

export const metadata = { title: "Products — Admin" };

export default async function AdminProductsPage() {
  const products = await getProducts();

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="font-display text-3xl">Products</h1>
        <Link href="/admin/products/new"
          className="px-4 py-2 bg-[var(--color-text)] text-[var(--color-background)] text-sm hover:opacity-80 transition-opacity">
          + Add Product
        </Link>
      </div>

      <div className="border border-[var(--color-border)] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
            <tr>
              {["Name", "Category", "Price", "Stock", "Flags", ""].map((h) => (
                <th key={h} className="text-left px-4 py-3 font-medium text-[var(--color-text-muted)]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface)] transition-colors">
                <td className="px-4 py-3 font-medium">{p.name}</td>
                <td className="px-4 py-3 text-[var(--color-text-muted)]">{p.category?.name ?? "—"}</td>
                <td className="px-4 py-3 tabular-nums">{p.price.toFixed(3)} KWD</td>
                <td className="px-4 py-3 tabular-nums">
                  <span className={p.stock === 0 ? "text-red-600" : ""}>{p.stock}</span>
                </td>
                <td className="px-4 py-3 flex gap-1 flex-wrap">
                  {!p.isActive && <Badge variant="muted">Hidden</Badge>}
                  {p.isFeatured && <Badge variant="warning">Featured</Badge>}
                  {p.isGiftCard && <Badge variant="default">Gift Card</Badge>}
                </td>
                <td className="px-4 py-3">
                  <Link href={`/admin/products/${p.id}`} className="text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
                    Edit →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && (
          <p className="text-sm text-[var(--color-text-muted)] px-4 py-8 text-center">No products yet.</p>
        )}
      </div>
    </div>
  );
}
