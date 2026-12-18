"use client";

import { useState } from "react";
import { api } from "@/lib/api";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", body: "" });
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    try {
      await api.post("/api/contact", form);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="max-w-7xl mx-auto px-6 py-16">
        <h1 className="font-display text-5xl mb-6">Contact</h1>
        <p className="text-[var(--color-text-muted)]">Thanks — we'll be in touch shortly.</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      <div className="max-w-xl">
        <h1 className="font-display text-5xl mb-4">Contact</h1>
        <p className="text-[var(--color-text-muted)] mb-10">Get in touch with any questions or enquiries.</p>

        <form onSubmit={submit} className="space-y-5">
          {[
            { key: "name", label: "Name", type: "text", required: true },
            { key: "email", label: "Email", type: "email", required: true },
            { key: "phone", label: "Phone", type: "tel", placeholder: "+965 XXXX XXXX" },
            { key: "subject", label: "Subject", type: "text", required: true },
          ].map(({ key, label, type, required, placeholder }) => (
            <div key={key}>
              <label className="block text-sm mb-1">{label}{required && " *"}</label>
              <input
                type={type}
                value={form[key as keyof typeof form]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                placeholder={placeholder}
                required={required}
                className="w-full border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-text)]"
              />
            </div>
          ))}
          <div>
            <label className="block text-sm mb-1">Message *</label>
            <textarea
              rows={5}
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              required
              className="w-full border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-text)] resize-none"
            />
          </div>
          {status === "error" && <p className="text-sm text-red-600">Something went wrong. Please try again.</p>}
          <button
            type="submit"
            disabled={status === "loading"}
            className="px-6 py-3 bg-[var(--color-text)] text-[var(--color-background)] text-sm hover:opacity-80 transition-opacity disabled:opacity-50"
          >
            {status === "loading" ? "Sending…" : "Send Message"}
          </button>
        </form>
      </div>
    </div>
  );
}
