"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { loginFromToken } from "@/lib/auth.client";

export default function AdminLogin() {
  const router = useRouter();
  const [email,         setEmail]         = useState("");
  const [password,      setPassword]      = useState("");
  const [error,         setError]         = useState("");
  const [loading,       setLoading]       = useState(false);
  const [keepSignedIn,  setKeepSignedIn]  = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res  = await api.post<{ token: string }>("/api/auth/login", { email, password });
      const user = await loginFromToken(res.token);
      if (!user || user.role === "Customer") {
        setError("Access denied. Admin or Employee accounts only.");
        return;
      }
      router.push("/admin");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex bg-page p-4 pt-[54px] gap-4 font-ui">

      {/* ── Left: form side ─────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-[400px] flex flex-col gap-7">

          {/* Logo */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-dark.svg"
            alt="Canvas Studio"
            className="w-24 h-auto"
          />

          {/* Heading + subtitle */}
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-[32px] font-normal text-gray-900 tracking-tight leading-[1.1]">
              Sign in to the studio
            </h1>
            <p className="font-ui text-sm text-gray-500">
              Use your Canvas Studio work email.
            </p>
          </div>

          {/* Error banner */}
          {error && (
            <div className="flex items-center gap-2.5 px-4 py-3 rounded-tight text-sm text-danger bg-danger/[0.08]">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                <rect x="3" y="7" width="10" height="7" rx="1.5"/>
                <path d="M5 7V5a3 3 0 0 1 6 0v2"/>
                <circle cx="8" cy="10.5" r="1" fill="currentColor" stroke="none"/>
              </svg>
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">

            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label className="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-accent">
                Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@canvasstudio.kw"
                className="w-full bg-sunken rounded-inner px-3.5 py-3 font-ui text-sm text-gray-900 placeholder-gray-400 border-2 border-transparent outline-none focus:bg-white focus:border-accent transition"
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-accent">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={e => { setPassword(e.target.value); if (error) setError(""); }}
                placeholder="••••••••"
                className={`w-full bg-sunken rounded-inner px-3.5 py-3 font-ui text-sm text-gray-900 placeholder-gray-400 border-2 outline-none focus:bg-white transition ${
                  error ? "border-danger focus:border-danger" : "border-transparent focus:border-accent"
                }`}
              />
            </div>

            {/* Keep signed in + Forgot password */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={keepSignedIn}
                  onChange={e => setKeepSignedIn(e.target.checked)}
                />
                {/* Custom checkbox */}
                <div className="w-5 h-5 rounded-mark border-2 border-ink bg-white peer-checked:bg-ink flex items-center justify-center transition-colors flex-shrink-0">
                  {keepSignedIn && (
                    <svg width="11" height="11" viewBox="0 0 11 11" fill="none" aria-hidden="true">
                      <path
                        d="M1.5 5.5L4.5 8.5L9.5 2.5"
                        stroke="white"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
                <span className="font-ui text-sm text-gray-700">Keep me signed in</span>
              </label>

              <a
                href="#"
                className="font-ui text-[13px] text-accent hover:underline"
              >
                Forgot password?
              </a>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ink text-white font-ui font-normal text-sm px-4 py-2.5 rounded-pill transition hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

        </div>
      </div>

      {/* ── Right: art panel ────────────────────────────────────────── */}
      <div className="hidden lg:flex w-[680px] flex-shrink-0 rounded-panel overflow-hidden relative bg-sunken">
        {/* Studio photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/admin/login-photo-1.jpeg" alt="" className="absolute inset-0 w-full h-full object-cover" />
        {/* Gradient overlay from bottom */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent pointer-events-none" />

        {/* Bottom-left card */}
        <div className="absolute bottom-0 left-0 right-0 p-10">
          <div className="bg-white rounded-card p-6 max-w-[480px]">
            <p className="font-display text-2xl font-normal text-gray-900 tracking-tight leading-snug mb-2">
              Let the art in you out.
            </p>
            <p className="font-ui text-sm text-gray-500">
              Studio admin for workshops, classes, events and the shop.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
