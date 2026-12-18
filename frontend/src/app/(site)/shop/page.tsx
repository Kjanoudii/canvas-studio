import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";
import Image from "next/image";
import Link from "next/link";

type Product = {
  id: number; name: string; slug: string; description: string | null;
  imageKey: string | null; price: number; stock: number; isFeatured: boolean; isGiftCard: boolean;
  category: { id: number; name: string; slug: string } | null;
};
type Category = { id: number; name: string; slug: string };

async function getData() {
  try {
    const [products, categories] = await Promise.all([
      api.get<Product[]>("/api/products", { revalidate: 60 }),
      api.get<Category[]>("/api/products/categories", { revalidate: 300 }),
    ]);
    return { products, categories };
  } catch { return { products: [], categories: [] }; }
}

export const metadata = { title: "Shop — Canvas Studio" };

export default async function ShopPage() {
  const { products, categories } = await getData();

  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      <h1 className="font-display text-5xl mb-4">Shop</h1>
      <p className="text-[var(--color-text-muted)] mb-10 max-w-xl">Art supplies, kits, and gift cards.</p>

      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-10">
          <Link href="/shop" className="text-sm px-4 py-1.5 border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-background)]">
            All
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={`/shop?category=${c.slug}`}
              className="text-sm px-4 py-1.5 border border-[var(--color-border)] hover:border-[var(--color-canvas-500)] transition-colors">
              {c.name}
            </Link>
          ))}
        </div>
      )}

      {products.length === 0 ? (
        <p className="text-[var(--color-text-muted)]">No products available right now.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {products.map((p) => {
            const img = mediaUrl(p.imageKey);
            return (
              <Link key={p.id} href={`/shop/${p.slug}`}
                className="group block border border-[var(--color-border)] hover:border-[var(--color-canvas-400)] transition-colors">
                <div className="aspect-square bg-[var(--color-surface)] overflow-hidden">
                  {img && (
                    <Image src={img} alt={p.name} width={0} height={0} sizes="280px"
                      className="w-full h-auto group-hover:scale-105 transition-transform duration-500" />
                  )}
                </div>
                <div className="p-4">
                  <p className="text-xs text-[var(--color-text-muted)] mb-1">{p.category?.name}</p>
                  <h2 className="text-sm font-medium mb-2 line-clamp-2">{p.name}</h2>
                  <div className="flex justify-between items-center text-sm">
                    <span>{p.price.toFixed(3)} KWD</span>
                    {p.stock === 0 && <span className="text-xs text-[var(--color-text-muted)]">Out of stock</span>}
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
