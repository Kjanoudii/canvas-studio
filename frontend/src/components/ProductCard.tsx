import Link from "next/link";

interface ProductCardProps {
  href: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  imageUrl?: string | null;
  outOfStock?: boolean;
}

export default function ProductCard({ href, name, price, compareAtPrice, imageUrl, outOfStock }: ProductCardProps) {
  return (
    <Link
      href={href}
      className="flex flex-col group bg-sunken rounded-card overflow-hidden"
    >
      <div className="w-full aspect-square overflow-hidden relative">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-sunken" />
        )}
        {outOfStock && (
          <span className="absolute top-0 left-0 font-ui text-xs text-white bg-brand px-3 py-1 tracking-wide">
            Out of Stock
          </span>
        )}
      </div>
      <div className="px-4 py-3 flex flex-col flex-1">
        <p className="font-display font-normal uppercase leading-tight mb-1 flex-1 text-ink text-lg">
          {name}
        </p>
        <div className="flex items-center gap-2 mt-2">
          <span className="font-ui font-medium text-base text-brand">
            {price.toFixed(3)} KWD
          </span>
          {compareAtPrice && compareAtPrice > price && (
            <span className="font-ui line-through text-sm text-brand opacity-50">
              {compareAtPrice.toFixed(3)} KWD
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
