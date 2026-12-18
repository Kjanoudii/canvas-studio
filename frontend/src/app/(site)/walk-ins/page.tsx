"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";
import FaqItem from "@/components/FaqItem";

interface WalkIn {
  id: number;
  title: string;
  description: string;
  startingPrice: number;
  durationMinutes?: number;
  imageUrls: string[];
  category?: string;
  isAvailable: boolean;
}

const FAQS = [
  {
    q: "Do I need to book in advance?",
    a: "No booking required. Simply walk in during our studio hours and we'll get you set up. If you're coming with a large group (6+), we recommend reaching out ahead of time so we can prepare your space.",
    defaultOpen: false,
  },
  {
    q: "What's included in the price?",
    a: "Everything. All materials, tools, aprons, and guided setup are included in the per-person price. You just need to show up — we take care of the rest.",
    defaultOpen: false,
  },
  {
    q: "How long does each activity take?",
    a: "Most walk-in activities take between 30 minutes and 2 hours depending on what you choose. You can work at your own pace — there's no time pressure.",
    defaultOpen: false,
  },
  {
    q: "Can I take my artwork home the same day?",
    a: "Most pieces go home with you right away. For ceramics that require firing or drying, we'll notify you when your artwork is ready for pickup — usually within a week.",
    defaultOpen: false,
  },
  {
    q: "Is there a minimum age for walk-in activities?",
    a: "Most activities are suitable for ages 10 and up. Some activities are family-friendly and open to younger children when accompanied by an adult. Check the activity listing or ask our team.",
    defaultOpen: false,
  },
  {
    q: "Can I book the studio privately for a group?",
    a: "Yes! For private group sessions — birthdays, hen parties, team events — we offer private studio bookings. Reach out through our Private Events page to plan your experience.",
    defaultOpen: false,
  },
];

export default function WalkInsPage() {
  const [items, setItems]           = useState<WalkIn[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory]     = useState("");
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get<WalkIn[]>("/api/walk-in-activities")
      .then(data => {
        const available = data.filter(a => a.isAvailable);
        setItems(available);
        const cats = [...new Set(available.map(a => a.category).filter(Boolean) as string[])].sort();
        setCategories(cats);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = category ? items.filter(a => a.category === category) : items;

  return (
    <div className="bg-white">

      {/* ── Hero ──────────────────────────────────────────────────── */}
      <section className="text-center pt-16 pb-10 px-6">
        <p className="font-sans text-xs font-normal tracking-[0.18em] uppercase text-gray-400 mb-4">
          No Booking Required · All Materials Included
        </p>
        <h1
          className="font-display font-normal uppercase text-gray-900 leading-none mb-6"
          style={{ fontSize: "clamp(2.8rem, 7vw, 6rem)" }}
        >
          Drop In & Start Creating
        </h1>
        <p className="font-sans text-gray-500 max-w-xl mx-auto leading-relaxed" style={{ fontSize: "clamp(1rem, 1.3vw, 1.15rem)" }}>
          No booking, no pressure. Walk into our studio any day during opening hours, pick an activity, and start creating. Everything you need is included — just bring yourself.
        </p>
      </section>

      {/* ── Filters + Listings ─────────────────────────────────── */}
      <section className="w-[90%] mx-auto pb-16">

        <div className="flex flex-wrap items-center gap-3 mb-10">
          <span className="font-display font-normal uppercase text-xs tracking-widest text-gray-400 mr-1">Filter by:</span>
          <button
            onClick={() => setCategory("")}
            className="font-sans text-sm font-normal px-5 py-2 border transition"
            style={{ borderRadius: 0, backgroundColor: category === "" ? "var(--color-accent)" : "transparent", borderColor: category === "" ? "var(--color-accent)" : "rgba(0,0,0,0.1)", color: category === "" ? "#fff" : "#555" }}
          >
            All Activities
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className="font-sans text-sm font-normal px-5 py-2 border transition"
              style={{ borderRadius: 0, backgroundColor: category === cat ? "var(--color-accent)" : "transparent", borderColor: category === cat ? "var(--color-accent)" : "rgba(0,0,0,0.1)", color: category === cat ? "#fff" : "#555" }}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse bg-canvas-100 h-[420px]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24">
            <p className="font-display font-normal uppercase text-gray-300 mb-3" style={{ fontSize: "clamp(1.5rem, 3vw, 2.5rem)" }}>No activities available</p>
            <p className="font-sans text-sm text-gray-400">Come back soon — we update the menu regularly.</p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            {filtered.map(item => {
              const cover = mediaUrl(item.imageUrls?.[0]);
              return (
                <div key={item.id} className="flex flex-col bg-canvas-50 border border-canvas-200">
                  <div className="relative w-full aspect-[4/3] overflow-hidden">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-canvas-100" />
                    )}
                    {item.category && (
                      <span
                        className="absolute top-0 left-0 font-sans text-white text-sm px-4 py-2"
                        style={{ backgroundColor: "var(--color-accent)" }}
                      >
                        {item.category}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col flex-1 p-5 gap-3">
                    <h3
                      className="font-display font-normal uppercase leading-tight"
                      style={{ fontSize: 18, color: "var(--color-accent)" }}
                    >
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="font-sans text-gray-700 leading-relaxed flex-1 line-clamp-3" style={{ fontSize: 14 }}>
                        {item.description}
                      </p>
                    )}
                    <p className="font-display font-normal" style={{ fontSize: 20, color: "var(--color-accent)" }}>
                      {Number(item.startingPrice).toFixed(2)} KWD
                      <span className="font-sans font-normal text-sm text-gray-400 ml-1">/ person</span>
                    </p>
                    <div
                      className="w-full text-center font-display font-normal uppercase tracking-widest text-white py-4"
                      style={{ backgroundColor: "var(--color-canvas-500)", fontSize: 14, borderRadius: 0 }}
                    >
                      Walk In — No Booking Needed
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── How It Works ─────────────────────────────────────────── */}
      <section className="flex flex-col lg:flex-row min-h-[900px]">
        <div className="relative w-full lg:w-1/2 min-h-[500px] lg:min-h-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/site/how-it-works.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <div className="w-full lg:w-1/2 bg-canvas-100 px-12 lg:px-20 py-20 flex flex-col justify-center">
          <p className="font-sans text-sm font-normal tracking-[0.18em] uppercase text-canvas-500 mb-6">
            No Booking &nbsp;&middot;&nbsp; All Materials Included
          </p>
          <h2
            className="font-display font-normal uppercase text-gray-900 leading-none mb-14"
            style={{ fontSize: "clamp(3rem, 5.5vw, 5rem)" }}
          >
            How It Works<br />in the Studio
          </h2>
          <div className="space-y-10">
            {[
              { n: "01", title: "Walk In", body: "No reservation needed. Visit us any day during studio hours and head straight to the activity menu." },
              { n: "02", title: "Pick an Activity", body: "Browse our menu of creative activities — pottery painting, canvas art, the Charm Bar, mirror decoration and more." },
              { n: "03", title: "Get Set Up", body: "Our team sets up your table with everything you need — materials, tools and an apron. No prep required on your end." },
              { n: "04", title: "Create & Take Home", body: "Work at your own pace. Most pieces go home the same day. Ceramics that need firing will be ready for pickup within a week." },
            ].map(step => (
              <div key={step.n} className="flex gap-8">
                <span className="font-display font-normal text-gray-900 w-16 shrink-0" style={{ fontSize: "clamp(2rem, 3vw, 2.8rem)" }}>{step.n}</span>
                <div>
                  <p className="font-display font-normal uppercase text-gray-900 mb-2" style={{ fontSize: "clamp(1rem, 1.6vw, 1.3rem)" }}>{step.title}</p>
                  <p className="font-sans text-gray-700 leading-relaxed" style={{ fontSize: "clamp(0.95rem, 1.2vw, 1.1rem)" }}>{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────── */}
      <section className="w-[90%] mx-auto py-20">
        <div className="text-center mb-12">
          <p className="font-sans text-xs font-normal tracking-[0.18em] uppercase text-gray-400 mb-3">Good to Know</p>
          <h2
            className="font-display font-normal uppercase text-gray-900 leading-none"
            style={{ fontSize: "clamp(2.2rem, 5vw, 4rem)" }}
          >
            Frequently Asked Questions<br />&amp; Policies
          </h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8">
          <div>
            {FAQS.filter((_, i) => i % 2 === 0).map((faq, i) => (
              <FaqItem key={i} q={faq.q} a={faq.a} defaultOpen={faq.defaultOpen} />
            ))}
          </div>
          <div>
            {FAQS.filter((_, i) => i % 2 !== 0).map((faq, i) => (
              <FaqItem key={i} q={faq.q} a={faq.a} defaultOpen={faq.defaultOpen} />
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <section className="flex flex-col lg:flex-row min-h-[480px]">
        <div className="relative w-full lg:w-1/2 min-h-[360px] lg:min-h-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/site/ws-6.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <div className="w-full lg:w-1/2 bg-canvas-500 px-10 lg:px-16 py-14 flex flex-col justify-center">
          <h2
            className="font-display font-normal uppercase text-white leading-none mb-5"
            style={{ fontSize: "clamp(1.8rem, 3.5vw, 3rem)" }}
          >
            Planning a Private<br />Group Session?
          </h2>
          <p className="font-sans text-sm text-white/80 leading-relaxed mb-8 max-w-md">
            Hosting a birthday, hen party, or team outing? We can book the studio exclusively for your group and tailor the activities to your occasion.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/private-events"
              className="inline-flex items-center justify-center font-display font-normal uppercase text-xs tracking-widest text-white px-7 py-4 hover:opacity-90 transition"
              style={{ borderRadius: 0, backgroundColor: "var(--color-accent)" }}
            >
              Book a Private Event
            </Link>
            <Link
              href="/workshops"
              className="inline-flex items-center justify-center font-display font-normal uppercase text-xs tracking-widest text-white px-7 py-4 hover:opacity-90 transition"
              style={{ borderRadius: 0, backgroundColor: "var(--color-accent)" }}
            >
              Browse Workshops
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
