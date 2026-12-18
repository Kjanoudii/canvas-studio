import Link from "next/link";

interface WorkshopCardProps {
  href: string;
  title: string;
  coverUrl?: string | null;
  date?: string | null;
  description?: string | null;
  spotsAvailable?: number | null;
  price?: number | null;
}

export default function WorkshopCard({ href, title, coverUrl, date, description, spotsAvailable, price }: WorkshopCardProps) {
  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: "var(--color-canvas-50)" }}>
      {/* Image + date badge */}
      <div className="relative w-full aspect-[4/3] overflow-hidden">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} alt={title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gray-100" />
        )}
        {date && (
          <span
            className="absolute bottom-0 right-0 font-sans text-white px-4 py-2"
            style={{ backgroundColor: "var(--color-accent)", fontSize: 15 }}
          >
            {date}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <h3
          className="font-display font-normal uppercase leading-tight"
          style={{ fontSize: 22, color: "var(--color-accent)" }}
        >
          {title}
        </h3>
        {description && (
          <p
            className="font-sans leading-relaxed flex-1 line-clamp-3"
            style={{ fontSize: 16, color: "var(--color-text-muted)" }}
          >
            {description}
          </p>
        )}
        {spotsAvailable != null && (
          <p
            className="font-sans leading-relaxed flex-1"
            style={{ fontSize: 16, color: "var(--color-text-muted)" }}
          >
            {spotsAvailable} spots available
          </p>
        )}
        {price != null && (
          <p className="font-display font-normal" style={{ fontSize: 22, color: "var(--color-accent)" }}>
            {Number(price).toFixed(2)} KWD
          </p>
        )}
        <Link
          href={href}
          className="block w-full text-center font-display font-normal uppercase tracking-widest text-white py-4 hover:opacity-90 transition"
          style={{ backgroundColor: "var(--color-accent)", fontSize: 17, borderRadius: 0 }}
        >
          Book Now
        </Link>
      </div>
    </div>
  );
}
