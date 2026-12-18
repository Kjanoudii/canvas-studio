"use client";
import React, { useState, useEffect } from "react";
import { api } from "@/lib/api";

interface StudioSettings {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  instagramHandle?: string;
  whatsappNumber?: string;
  currency?: string;
  timezone?: string;
}

export default function StudioSettingsPage() {
  const [form, setForm]     = useState<StudioSettings>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [banner, setBanner]   = useState<"success" | "error" | null>(null);

  useEffect(() => {
    api.get<StudioSettings>("/api/settings/studio")
      .then(setForm).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 2000);
    return () => clearTimeout(t);
  }, [banner]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/api/settings/studio", form);
      setBanner("success");
    } catch {
      setBanner("error");
    } finally { setSaving(false); }
  }

  const inputCls = "w-full bg-sunken rounded-inner px-3.5 py-2.5 font-ui text-sm text-gray-900 border-2 border-transparent focus:outline-none focus:bg-white focus:border-accent transition-colors";

  return (
    <div className="p-6 max-w-2xl">
      <p className="font-ui text-xs text-olive-ui mb-0.5 tracking-wide">Settings › Studio details</p>
      <h1 className="font-display text-2xl font-normal text-brand leading-tight">Studio details</h1>
      <p className="font-ui text-sm text-olive-ui mt-1 mb-6">Basic information about your studio shown across the site.</p>

      {banner === "success" && (
        <div className="bg-info/10 text-info rounded-tight px-4 py-2.5 font-ui text-sm mb-4">Settings saved.</div>
      )}
      {banner === "error" && (
        <div className="bg-danger/10 text-danger rounded-tight px-4 py-2.5 font-ui text-sm mb-4">Save failed — try again.</div>
      )}

      {loading ? <div className="bg-white rounded-card p-6 animate-pulse h-48" /> : (
        <form onSubmit={handleSave} className="flex flex-col gap-5">
          <div className="bg-white rounded-card p-5 flex flex-col gap-4">
            <h2 className="font-display font-normal text-sm text-gray-900">Identity</h2>
            <div>
              <label className="font-ui text-xs text-olive-ui block mb-1">Studio name</label>
              <input className={inputCls} value={form.name ?? ""}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-ui text-xs text-olive-ui block mb-1">Email</label>
                <input type="email" className={inputCls} value={form.email ?? ""}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <label className="font-ui text-xs text-olive-ui block mb-1">Phone</label>
                <input className={inputCls} placeholder="+965 XXXX XXXX" value={form.phone ?? ""}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-card p-5 flex flex-col gap-4">
            <h2 className="font-display font-normal text-sm text-gray-900">Address</h2>
            <div>
              <label className="font-ui text-xs text-olive-ui block mb-1">Address</label>
              <input className={inputCls} value={form.address ?? ""}
                onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
            </div>
          </div>

          <div className="bg-white rounded-card p-5 flex flex-col gap-4">
            <h2 className="font-display font-normal text-sm text-gray-900">Social & contact</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-ui text-xs text-olive-ui block mb-1">Instagram handle</label>
                <input className={inputCls} placeholder="@canvasstudio" value={form.instagramHandle ?? ""}
                  onChange={e => setForm(f => ({ ...f, instagramHandle: e.target.value }))} />
              </div>
              <div>
                <label className="font-ui text-xs text-olive-ui block mb-1">WhatsApp number</label>
                <input className={inputCls} placeholder="+965 XXXX XXXX" value={form.whatsappNumber ?? ""}
                  onChange={e => setForm(f => ({ ...f, whatsappNumber: e.target.value }))} />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving}
              className="bg-ink text-white font-ui font-normal text-sm px-5 py-2.5 rounded-pill disabled:opacity-50">
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
