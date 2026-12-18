"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { loginFromToken } from "@/lib/auth.client";
import { PhoneInput } from "@/components/PhoneInput";


export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab]           = useState<"login" | "register">("login");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const [login, setLogin] = useState({ email: "", password: "" });
  const [reg, setReg]     = useState({ email: "", password: "", name: "", phone: "" });

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const { token } = await api.post<{ token: string }>("/api/auth/login", login);
      await loginFromToken(token);
      window.dispatchEvent(new Event("cs_user_update"));
      router.push("/account");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Invalid email or password.");
    } finally { setLoading(false); }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const { token } = await api.post<{ token: string }>("/api/auth/register", reg);
      await loginFromToken(token);
      window.dispatchEvent(new Event("cs_user_update"));
      router.push("/account");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Registration failed.");
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex bg-page p-4 pt-[54px] gap-4 font-ui">

      {/* ── Left: form ──────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-[400px] flex flex-col gap-7">

          {/* Logo */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-dark.svg" alt="Canvas Studio" className="w-24 h-auto" />

          {/* Heading */}
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-[32px] font-normal text-gray-900 tracking-tight leading-[1.1]">
              {tab === "login" ? "Welcome back" : "Create an account"}
            </h1>
            <p className="font-ui text-sm text-gray-500">
              {tab === "login"
                ? "Sign in to view your bookings and orders."
                : "Join Canvas Studio to book workshops and track your orders."}
            </p>
          </div>

          {/* Tab switcher */}
          <div className="flex gap-1 bg-sunken p-1">
            {(["login", "register"] as const).map(t => (
              <button key={t} onClick={() => { setTab(t); setError(""); }}
                className={`flex-1 py-2 font-ui text-sm font-normal transition ${
                  tab === t ? "bg-white shadow-sm text-gray-800" : "text-gray-500 hover:text-gray-700"
                }`}>
                {t === "login" ? "Sign In" : "Register"}
              </button>
            ))}
          </div>

          {/* Error banner */}
          {error && (
            <div className="flex items-center gap-2.5 px-4 py-3 text-sm text-danger bg-danger/[0.08]">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                <circle cx="8" cy="8" r="6"/><path d="M8 5v3M8 11h.01"/>
              </svg>
              {error}
            </div>
          )}

          {/* Sign In form */}
          {tab === "login" ? (
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-brand">Email</label>
                <input
                  required type="email" autoComplete="email"
                  value={login.email}
                  onChange={e => setLogin(l => ({ ...l, email: e.target.value }))}
                  placeholder="you@example.com"
                  className="w-full bg-sunken px-3.5 py-3 font-ui text-sm text-gray-900 placeholder-gray-400 border-2 border-transparent outline-none focus:bg-white focus:border-accent transition"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-brand">Password</label>
                <input
                  required type="password" autoComplete="current-password"
                  value={login.password}
                  onChange={e => { setLogin(l => ({ ...l, password: e.target.value })); if (error) setError(""); }}
                  placeholder="••••••••"
                  className={`w-full bg-sunken px-3.5 py-3 font-ui text-sm text-gray-900 placeholder-gray-400 border-2 outline-none focus:bg-white transition ${
                    error ? "border-danger focus:border-danger" : "border-transparent focus:border-accent"
                  }`}
                />
              </div>
              <div className="flex items-center justify-end">
                <a href="#" className="font-ui text-[13px] text-accent hover:underline">Forgot password?</a>
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-ink text-white font-ui font-normal text-sm px-4 py-2.5 transition hover:opacity-90 disabled:opacity-50">
                {loading ? "Signing in…" : "Sign In"}
              </button>
            </form>
          ) : (
            /* Register form */
            <form onSubmit={handleRegister} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-brand">Full Name</label>
                <input
                  required value={reg.name}
                  onChange={e => setReg(r => ({ ...r, name: e.target.value }))}
                  placeholder="Your name"
                  className="w-full bg-sunken px-3.5 py-3 font-ui text-sm text-gray-900 placeholder-gray-400 border-2 border-transparent outline-none focus:bg-white focus:border-accent transition"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-brand">Email</label>
                <input
                  required type="email" autoComplete="email"
                  value={reg.email}
                  onChange={e => setReg(r => ({ ...r, email: e.target.value }))}
                  placeholder="you@example.com"
                  className="w-full bg-sunken px-3.5 py-3 font-ui text-sm text-gray-900 placeholder-gray-400 border-2 border-transparent outline-none focus:bg-white focus:border-accent transition"
                />
              </div>
              <PhoneInput required label="Phone" labelClassName="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-brand" value={reg.phone} onChange={v => setReg(r => ({ ...r, phone: v }))} inputClassName="font-ui bg-sunken focus:bg-white" />
              <div className="flex flex-col gap-1.5">
                <label className="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-brand">Password</label>
                <input
                  required type="password" minLength={6} autoComplete="new-password"
                  value={reg.password}
                  onChange={e => setReg(r => ({ ...r, password: e.target.value }))}
                  placeholder="Min. 6 characters"
                  className="w-full bg-sunken px-3.5 py-3 font-ui text-sm text-gray-900 placeholder-gray-400 border-2 border-transparent outline-none focus:bg-white focus:border-accent transition"
                />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-ink text-white font-ui font-normal text-sm px-4 py-2.5 transition hover:opacity-90 disabled:opacity-50">
                {loading ? "Creating account…" : "Create Account"}
              </button>
            </form>
          )}

        </div>
      </div>

      {/* ── Right: photo panel ──────────────────────────────────── */}
      <div className="hidden lg:flex w-[680px] flex-shrink-0 overflow-hidden relative bg-sunken">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/admin/login-photo-1.jpeg" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent pointer-events-none" />
        <div className="absolute bottom-0 left-0 right-0 p-10">
          <div className="bg-white p-6 max-w-[480px]">
            <p className="font-display text-2xl font-normal text-gray-900 tracking-tight leading-snug mb-2">
              Let the art in you out.
            </p>
            <p className="font-ui text-sm text-gray-500">
              Book workshops, track your orders and manage your bookings.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
