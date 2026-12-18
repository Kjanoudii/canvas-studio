"use client";
import React, { useState } from "react";
import { api } from "@/lib/api";
import { PhoneInput } from "@/components/PhoneInput";

const TYPES = ["Artist", "Instructor", "Workshop Host", "Studio Rental", "Creative Collaboration", "Other"];

interface Form {
  name: string; email: string; phone: string;
  type: string; portfolioUrl: string; socialLinks: string; message: string;
}
const EMPTY: Form = { name: "", email: "", phone: "", type: "", portfolioUrl: "", socialLinks: "", message: "" };

export default function CollaboratePage() {
  const [form, setForm] = useState<Form>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  function set(k: keyof Form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [k]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setError("");
    try {
      await api.post("/api/collaborate", {
        name: form.name, email: form.email, phone: form.phone || null,
        type: form.type || "Other",
        portfolioUrl: form.portfolioUrl || null,
        socialLinks: form.socialLinks || null,
        message: form.message,
      });
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const opportunities = [
    { title: "Artist & Instructor", desc: "Lead workshops and share your craft with our community." },
    { title: "Workshop Host", desc: "Bring your existing workshop concept to our studio space." },
    { title: "Studio Rental", desc: "Rent our fully-equipped studio for shoots, events or classes." },
    { title: "Creative Collaborations", desc: "Brand activations, art installations, commissions and more." },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-12 py-6">
      <section className="text-center space-y-3">
        <p className="text-xs font-normal tracking-widest uppercase text-canvas-500">Work With Us</p>
        <h1 className="text-3xl font-normal text-gray-900">Collaborate With Us</h1>
        <p className="text-gray-500 max-w-xl mx-auto">We&apos;re always looking for talented artists, instructors and creative partners. If you&apos;d like to work with Canvas Studio, we&apos;d love to hear from you.</p>
      </section>

      <div className="grid sm:grid-cols-2 gap-4">
        {opportunities.map(o => (
          <div key={o.title} className="bg-white border border-black/[0.07] p-5">
            <h3 className="font-normal text-gray-800 mb-1">{o.title}</h3>
            <p className="text-sm text-gray-500">{o.desc}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-black/[0.07] p-6 md:p-8">
        {submitted ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-14 h-14 bg-accent/10 flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-normal text-gray-800">Application received!</h2>
            <p className="text-gray-500">Thank you, {form.name}. We&apos;ll review your application and be in touch at {form.email}.</p>
            <button onClick={() => { setForm(EMPTY); setSubmitted(false); }} className="text-sm text-accent hover:underline">Submit another application</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <h2 className="text-lg font-normal text-gray-800 mb-4">Tell us about yourself</h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Full name *</label>
                <input required value={form.name} onChange={set("name")}
                  className="w-full border border-black/[0.07] px-3 py-2 text-sm focus:outline-none focus:border-accent/60" />
              </div>
              <PhoneInput label="Phone" value={form.phone} onChange={v => setForm(f => ({ ...f, phone: v }))} />
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">Email *</label>
              <input required type="email" value={form.email} onChange={set("email")}
                className="w-full border border-black/[0.07] px-3 py-2 text-sm focus:outline-none focus:border-accent/60" />
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">Type of collaboration</label>
              <div className="relative">
                <button
                  type="button"
                  className="w-full flex items-center justify-between border border-black/[0.07] px-3 py-2 text-sm bg-white focus:outline-none focus:border-accent/60"
                  onClick={e => { const el = e.currentTarget.nextElementSibling as HTMLElement; el.style.display = el.style.display === "block" ? "none" : "block"; }}
                >
                  <span className={form.type ? "text-gray-800" : "text-gray-400"}>{form.type || "Select…"}</span>
                  <span className="text-gray-400 text-xs">▼</span>
                </button>
                <div className="absolute top-full left-0 right-0 z-20 border border-black/[0.07] border-t-0 bg-white shadow-sm" style={{ display: "none" }}>
                  {TYPES.map(t => (
                    <button key={t} type="button" onClick={e => { setForm(f => ({ ...f, type: t })); const parent = e.currentTarget.parentElement as HTMLElement; parent.style.display = "none"; }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-canvas-50 transition">
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Portfolio / website URL</label>
                <input type="url" value={form.portfolioUrl} onChange={set("portfolioUrl")} placeholder="https://"
                  className="w-full border border-black/[0.07] px-3 py-2 text-sm focus:outline-none focus:border-accent/60" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Instagram / social links</label>
                <input value={form.socialLinks} onChange={set("socialLinks")} placeholder="@handle"
                  className="w-full border border-black/[0.07] px-3 py-2 text-sm focus:outline-none focus:border-accent/60" />
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">Tell us more *</label>
              <textarea required rows={5} value={form.message} onChange={set("message")}
                placeholder="Tell us about your work, your experience, what you'd like to do with us, and any relevant background."
                className="w-full border border-black/[0.07] px-3 py-2 text-sm focus:outline-none focus:border-accent/60 resize-none" />
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <button type="submit" disabled={submitting}
              className="w-full py-3 bg-accent text-white text-sm font-normal hover:opacity-90 disabled:opacity-50 transition">
              {submitting ? "Sending…" : "Submit Application"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
