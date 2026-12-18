"use client";
import React, { useState } from "react";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import { api } from "@/lib/api";

function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !agreed) return;
    setState("loading");
    try {
      await api.post("/api/newsletter/subscribe", { email: email.trim() });
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return <p className="font-ui text-base text-gray-700 font-normal">You&apos;re subscribed!</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl mx-auto space-y-4">
      <div className="flex border border-black/20 overflow-hidden">
        <div className="flex items-center px-4 text-gray-400 shrink-0">
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
        </div>
        <input
          type="email" required value={email} onChange={e => setEmail(e.target.value)}
          placeholder="Your Email Address"
          className="flex-1 font-ui text-sm py-4 focus:outline-none bg-transparent"
        />
        <button type="submit" disabled={state === "loading" || !agreed}
          className="font-ui font-normal text-xs uppercase tracking-widest px-6 py-4 bg-accent text-white disabled:opacity-50 transition shrink-0">
          {state === "loading" ? "…" : "Get Started"}
        </button>
      </div>
      <label className="flex items-center justify-center gap-2.5 cursor-pointer">
        <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="accent-tomato" />
        <span className="font-ui text-xs text-gray-500">
          I agree that my submitted data is being{" "}
          <Link href="/privacy" className="text-tomato hover:underline">collected and stored.</Link>
        </span>
      </label>
      {state === "error" && <p className="font-ui text-xs text-red-500">Could not subscribe. Try again.</p>}
    </form>
  );
}

export default function StayInTheLoop() {
  return (
    <section className="py-20 text-center bg-white">
      <div className="w-[90%] mx-auto border-t border-black/[0.06] mb-20" />
      <div className="w-[90%] mx-auto">
        <Reveal animation="fade-up">
          <h2 className="font-display font-normal uppercase text-gray-900 leading-none mb-12"
            style={{ fontSize: "clamp(3rem, 10vw, 9rem)" }}>
            Stay in the Loop
          </h2>
        </Reveal>
        <Reveal animation="fade-up" delay={150}>
          <NewsletterForm />
        </Reveal>
      </div>
    </section>
  );
}
