"use client";
import React, { useState } from "react";
import { api } from "@/lib/api";
import { getClientUser } from "@/lib/auth.client";
import { PhoneInput } from "@/components/PhoneInput";
import { FormSuccessState } from "@/components/FormSuccessState";

const INPUT = "w-full font-sans text-sm bg-canvas-50 border border-black/[0.09] px-4 py-3 focus:outline-none focus:border-accent/60 focus:bg-white transition placeholder-gray-400";
const LABEL = "block font-sans text-xs font-normal text-gray-500 mb-1.5 uppercase tracking-wide";

const SERVICE_TYPES = [
  "Team Building Workshop",
  "Company Retreat Activity",
  "Product Launch Activation",
  "Staff Appreciation Event",
  "Client Entertainment",
  "Other",
];

const BUDGET_RANGES = [
  "Under 500 KWD",
  "500–1,000 KWD",
  "1,000–2,500 KWD",
  "2,500–5,000 KWD",
  "5,000+ KWD",
];

const WHAT_INCLUDED = [
  {
    title: "Materials & Setup",
    body: "All art supplies, tools, and studio space fully prepared before your team arrives — nothing to bring.",
  },
  {
    title: "Expert Facilitation",
    body: "Our instructors guide the experience from start to finish. No prior art skills needed from anyone.",
  },
  {
    title: "Custom Theme",
    body: "We tailor the activity to your brand, team goals, or event theme — fully personalized to your vision.",
  },
];

const STEPS = [
  { n: "01", title: "Submit Your Inquiry", body: "Fill out the form below with your company details, service type, and preferred date." },
  { n: "02", title: "We'll Reach Out", body: "Our team contacts you within 24–48 hours to discuss your vision, group size, and logistics." },
  { n: "03", title: "Custom Proposal", body: "You receive a tailored proposal with pricing, activity options, and everything you need to decide." },
];

function DropdownField({
  label, value, onChange, options, placeholder = "Select...", required,
}: {
  label: string; value: string; onChange: (v: string) => void;
  options: string[]; placeholder?: string; required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <label className={LABEL}>{label}{required ? " *" : ""}</label>
      <div className="relative">
        <button type="button" onClick={() => setOpen(o => !o)}
          className="w-full flex items-center justify-between bg-canvas-50 border border-black/[0.09] px-4 py-3 font-sans text-sm text-left focus:outline-none focus:border-accent/60 transition"
          style={{ borderRadius: 0 }}>
          <span className={value ? "text-gray-800" : "text-gray-400"}>{value || placeholder}</span>
          <span className="text-gray-400 ml-2 text-xs">{open ? "▲" : "▼"}</span>
        </button>
        {open && (
          <div className="absolute top-full left-0 right-0 z-20 border border-black/[0.09] border-t-0 bg-white shadow-sm">
            {options.map(opt => (
              <button key={opt} type="button" onClick={() => { onChange(opt); setOpen(false); }}
                className="w-full text-left px-4 py-3 font-sans text-sm hover:bg-canvas-50 transition"
                style={{ backgroundColor: value === opt ? "var(--color-canvas-100)" : undefined, borderRadius: 0 }}>
                {opt}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CorporatePage() {
  const user = getClientUser();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    contactName: user ? `${user.firstName} ${user.lastName}`.trim() : "",
    contactEmail: user?.email ?? "",
    contactPhone: "",
    companyName: "",
    serviceType: "",
    eventDate: "",
    location: "",
    budgetRange: "",
    additionalNotes: "",
  });

  function set(key: keyof typeof form, value: string) {
    setForm(f => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true); setError("");
    try {
      await api.post("/api/corporate-inquiries", {
        contactName: form.contactName,
        contactEmail: form.contactEmail,
        contactPhone: form.contactPhone,
        companyName: form.companyName,
        serviceType: form.serviceType,
        eventDate: form.eventDate ? new Date(form.eventDate).toISOString() : null,
        location: form.location || null,
        budgetRange: form.budgetRange || null,
        additionalNotes: form.additionalNotes || null,
      });
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <FormSuccessState
        title="Inquiry Received!"
        body="Our team will get back to you within 24-48 hours to discuss your corporate experience."
      />
    );
  }

  return (
    <div className="bg-white min-h-screen">

      {/* ── Header ───────────────────────────────────────────────── */}
      <div className="border-b border-black/5 py-16 bg-canvas-700">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <p className="font-sans text-xs font-normal uppercase tracking-[0.2em] mb-3 text-canvas-200">For Companies</p>
          <h1 className="font-display text-5xl lg:text-6xl font-normal mb-4 text-canvas-50">Corporate Services</h1>
          <p className="font-sans text-lg max-w-xl mx-auto text-canvas-200">
            Engage your team with hands-on creative experiences — from team-building workshops to branded activations.
          </p>
        </div>
      </div>

      {/* ── Trusted by ───────────────────────────────────────────── */}
      <div className="bg-white border-b border-black/5 py-8">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <p className="font-sans text-xs font-normal uppercase tracking-widest text-gray-400 mb-5">Trusted by</p>
          <div className="flex flex-wrap justify-center gap-3">
            {["Givenchy", "DKNY", "Boucheron", "Porsche", "Zain", "IQOS", "LUSH", "L'Occitane"].map(b => (
              <span key={b} className="font-sans text-sm text-gray-500 bg-canvas-50 px-4 py-1.5 border border-black/[0.06]">
                {b}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Hero image ───────────────────────────────────────────── */}
      <div className="w-full overflow-hidden" style={{ height: 480 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/site/corporate-hero.jpg" alt="Corporate activation at Canvas Studio" className="w-full h-full object-cover" />
      </div>

      {/* ── What's included ──────────────────────────────────────── */}
      <section className="py-20 bg-canvas-100">
        <div className="w-[90%] mx-auto">
          <p className="font-sans text-xs uppercase tracking-widest mb-3 text-center text-accent">What you get</p>
          <h2 className="font-display font-normal text-center mb-14 text-gray-900" style={{ fontSize: "clamp(2rem, 4vw, 3.2rem)" }}>
            Everything Included
          </h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {WHAT_INCLUDED.map(item => (
              <div key={item.title} className="bg-white border border-black/[0.07] p-8">
                <h3 className="font-display font-normal uppercase mb-3 text-accent" style={{ fontSize: 20 }}>{item.title}</h3>
                <p className="font-sans text-sm text-gray-500 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats bar ────────────────────────────────────────────── */}
      <div className="border-y border-black/[0.05] bg-white">
        <div className="w-[90%] mx-auto py-10 flex flex-wrap justify-center gap-10 text-center">
          {[
            { label: "Group Size", value: "10–100 people" },
            { label: "Duration", value: "2–4 hours" },
            { label: "Location", value: "Studio or your venue" },
            { label: "Response time", value: "Within 48 hours" },
          ].map(s => (
            <div key={s.label}>
              <p className="font-display font-normal uppercase text-accent" style={{ fontSize: 22 }}>{s.value}</p>
              <p className="font-sans text-xs text-gray-400 uppercase tracking-widest mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Process steps ────────────────────────────────────────── */}
      <section className="py-20 bg-white">
        <div className="w-[90%] mx-auto">
          <p className="font-sans text-xs uppercase tracking-widest mb-3 text-center text-accent">How it works</p>
          <h2 className="font-display font-normal text-center mb-14 text-gray-900" style={{ fontSize: "clamp(2rem, 4vw, 3.2rem)" }}>
            Three Simple Steps
          </h2>
          <div className="grid sm:grid-cols-3 gap-10">
            {STEPS.map(step => (
              <div key={step.n} className="flex flex-col gap-3">
                <span className="font-display font-normal leading-none text-accent/20" style={{ fontSize: 60 }}>{step.n}</span>
                <h3 className="font-display font-normal uppercase text-gray-900" style={{ fontSize: 20 }}>{step.title}</h3>
                <p className="font-sans text-sm text-gray-500 leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Form ─────────────────────────────────────────────────── */}
      <div className="max-w-2xl mx-auto px-6 py-16">
        <p className="font-sans text-xs uppercase tracking-widest mb-2 text-center text-accent">Ready to book?</p>
        <h2 className="font-display font-normal text-center mb-10 text-gray-900" style={{ fontSize: "clamp(1.8rem, 3vw, 2.5rem)" }}>
          Send an Inquiry
        </h2>
        <form onSubmit={handleSubmit} className="bg-white border border-black/[0.07] p-8 space-y-5">

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL}>Contact Name *</label>
              <input required value={form.contactName} onChange={e => set("contactName", e.target.value)} className={INPUT} />
            </div>
            <div>
              <label className={LABEL}>Company Name *</label>
              <input required value={form.companyName} onChange={e => set("companyName", e.target.value)} className={INPUT} />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL}>Email *</label>
              <input required type="email" value={form.contactEmail} onChange={e => set("contactEmail", e.target.value)} className={INPUT} />
            </div>
            <PhoneInput required label="Phone" value={form.contactPhone} onChange={v => set("contactPhone", v)} />
          </div>

          <DropdownField
            label="Service Type" required
            value={form.serviceType} onChange={v => set("serviceType", v)}
            options={SERVICE_TYPES} placeholder="Select a service type..."
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL}>Preferred Date (optional)</label>
              <input type="date" value={form.eventDate} onChange={e => set("eventDate", e.target.value)} className={INPUT} />
            </div>
            <div>
              <label className={LABEL}>Location (optional)</label>
              <input value={form.location} onChange={e => set("location", e.target.value)} placeholder="At studio / your venue" className={INPUT} />
            </div>
          </div>

          <DropdownField
            label="Budget Range (optional)"
            value={form.budgetRange} onChange={v => set("budgetRange", v)}
            options={BUDGET_RANGES} placeholder="Not specified"
          />

          <div>
            <label className={LABEL}>Additional Notes (optional)</label>
            <textarea rows={3} value={form.additionalNotes} onChange={e => set("additionalNotes", e.target.value)}
              placeholder="Number of attendees, specific goals, theme ideas..."
              className={`${INPUT} resize-none`} />
          </div>

          {error && <p className="font-sans text-sm text-red-500">{error}</p>}

          <button type="submit" disabled={submitting}
            className="w-full font-display font-normal uppercase text-white py-4 hover:opacity-90 transition disabled:opacity-50 bg-accent"
            style={{ fontSize: 17, letterSpacing: 1, borderRadius: 0 }}>
            {submitting ? "Sending..." : "Submit Inquiry"}
          </button>
        </form>
      </div>

    </div>
  );
}
