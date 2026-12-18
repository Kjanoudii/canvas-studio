"use client";
import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";

interface NotificationSettingResponse {
  id: number; eventType: string; emailEnabled: boolean; whatsAppEnabled: boolean;
}
interface RowState { eventType: string; emailEnabled: boolean; whatsAppEnabled: boolean; }

const EVENTS: { type: string; label: string; description: string }[] = [
  { type: "booking.confirmed",              label: "Booking confirmed",              description: "Sent when a customer's session booking is confirmed" },
  { type: "session.reminder",               label: "Session reminder",               description: "Sent 24 hours before the session starts" },
  { type: "payment.receipt",                label: "Payment receipt",                description: "Sent when a payment is successfully processed" },
  { type: "waitlist.spot_opened",           label: "Spot opened on waitlist",        description: "Sent when a cancellation opens a seat for a waitlisted customer" },
  { type: "booking.rescheduled_or_cancelled", label: "Booking rescheduled or cancelled", description: "Sent when a booking date changes or is cancelled" },
  { type: "order.pickup_ready",             label: "Order ready for pickup",         description: "Sent when a shop order is ready to collect at the studio" },
  { type: "artwork.pickup_ready",           label: "Artwork ready for pickup",       description: "Sent when finished artwork is glazed and ready to collect" },
  { type: "artwork.pickup_reminder",        label: "Artwork pickup reminder",        description: "Reminder sent if artwork hasn't been collected after 7 days" },
  { type: "giftcard.received",              label: "Gift card received",             description: "Sent when a customer receives a gift card" },
];

const ALL_TYPES = EVENTS.map(e => e.type);

function defaultRows(): RowState[] {
  return ALL_TYPES.map(t => ({ eventType: t, emailEnabled: true, whatsAppEnabled: false }));
}

function IcoEmail() {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="16" height="13" rx="2" /><path d="M2 7l8 5 8-5" />
    </svg>
  );
}

function IcoWhatsApp() {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h16a1 1 0 011 1v9a1 1 0 01-1 1H6l-4 3V4a1 1 0 011-1z" />
    </svg>
  );
}

function Toggle({ enabled, onToggle, label }: { enabled: boolean; onToggle: () => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={enabled} aria-label={label} onClick={onToggle}
      className={`w-10 h-6 rounded-pill relative cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${enabled ? "bg-ink" : "bg-sunken"}`}>
      <span className={`absolute top-0.5 w-5 h-5 rounded-pill bg-white shadow-sm transition-transform duration-200 ${enabled ? "translate-x-4" : "translate-x-0.5"}`} />
    </button>
  );
}

export default function NotificationsSettingsPage() {
  const [rows, setRows]       = useState<RowState[]>(defaultRows());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [banner, setBanner]   = useState<"success" | "error" | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    api.get<NotificationSettingResponse[]>("/api/notification-settings")
      .then(data => {
        if (cancelled) return;
        const map = new Map(data.map(s => [s.eventType, s]));
        setRows(ALL_TYPES.map(t => {
          const saved = map.get(t);
          return saved
            ? { eventType: t, emailEnabled: saved.emailEnabled, whatsAppEnabled: saved.whatsAppEnabled }
            : { eventType: t, emailEnabled: true, whatsAppEnabled: false };
        }));
      })
      .catch(() => {}).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 2500);
    return () => clearTimeout(t);
  }, [banner]);

  const toggle = useCallback((eventType: string, channel: "email" | "whatsapp") => {
    setRows(prev => prev.map(r =>
      r.eventType === eventType ? {
        ...r,
        emailEnabled:    channel === "email"    ? !r.emailEnabled    : r.emailEnabled,
        whatsAppEnabled: channel === "whatsapp" ? !r.whatsAppEnabled : r.whatsAppEnabled,
      } : r
    ));
  }, []);

  const handleSave = async () => {
    setSaving(true); setErrorMsg("");
    try {
      await api.put("/api/notification-settings", rows.map(r => ({
        eventType: r.eventType, emailEnabled: r.emailEnabled, whatsAppEnabled: r.whatsAppEnabled,
      })));
      setBanner("success");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Save failed.");
      setBanner("error");
    } finally { setSaving(false); }
  };

  const rowMap = new Map(rows.map(r => [r.eventType, r]));

  return (
    <div>
      <div className="mb-7">
        <h1 className="font-display text-2xl font-normal text-gray-900">Customer notifications</h1>
        <p className="font-ui text-sm text-olive-ui mt-1">Choose which events trigger a message to your customers.</p>
      </div>

      {banner === "success" && (
        <div className="mb-5 bg-info/10 text-info rounded-tight px-4 py-3 font-ui text-sm font-normal">Settings saved.</div>
      )}
      {banner === "error" && (
        <div className="mb-5 bg-red-50 text-danger rounded-tight px-4 py-3 font-ui text-sm font-normal">
          {errorMsg || "Could not save settings."}
        </div>
      )}

      <div className="flex gap-6 items-start">
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="bg-white rounded-card p-10 flex items-center justify-center">
              <span className="font-ui text-sm text-olive-ui animate-pulse">Loading…</span>
            </div>
          ) : (
            <div className="bg-white rounded-card border border-black/5 shadow-sm divide-y divide-black/5">
              <div className="flex items-center px-5 py-2.5">
                <div className="flex-1" />
                <div className="flex items-center gap-6 shrink-0">
                  <span className="font-ui text-[10px] font-normal uppercase tracking-wider text-olive-ui flex items-center gap-1 w-14 justify-center"><IcoEmail /> Email</span>
                  <span className="font-ui text-[10px] font-normal uppercase tracking-wider text-olive-ui flex items-center gap-1 w-14 justify-center"><IcoWhatsApp /> WhatsApp</span>
                </div>
              </div>
              {EVENTS.map(evt => {
                const row = rowMap.get(evt.type) ?? { eventType: evt.type, emailEnabled: true, whatsAppEnabled: false };
                return (
                  <div key={evt.type} className="flex items-center px-5 py-4 gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-ui text-sm font-normal text-gray-900">{evt.label}</p>
                      <p className="font-ui text-xs text-olive-ui mt-0.5">{evt.description}</p>
                    </div>
                    <div className="flex items-center gap-6 shrink-0">
                      <div className="w-14 flex justify-center">
                        <Toggle enabled={row.emailEnabled} onToggle={() => toggle(evt.type, "email")} label={`${evt.label} — Email`} />
                      </div>
                      <div className="w-14 flex justify-center">
                        <Toggle enabled={row.whatsAppEnabled} onToggle={() => toggle(evt.type, "whatsapp")} label={`${evt.label} — WhatsApp`} />
                      </div>
                    </div>
                  </div>
                );
              })}
              <div className="px-5 py-4 flex justify-end">
                <button type="button" onClick={handleSave} disabled={saving}
                  className="bg-ink text-white rounded-pill px-5 py-2 font-ui font-normal text-sm transition-opacity hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed">
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="w-72 shrink-0 space-y-3">
          <div className="bg-white rounded-card border border-black/5 shadow-sm p-5">
            <p className="font-ui text-xs font-normal uppercase tracking-[0.1em] text-olive-ui mb-4">Channels</p>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-inner bg-sunken flex items-center justify-center shrink-0 text-olive-ui"><IcoEmail /></div>
                <div>
                  <p className="font-ui text-sm font-normal text-gray-900">Email</p>
                  <p className="font-ui text-xs text-olive-ui mt-0.5">Sent to the customer's registered email address</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-inner bg-sunken flex items-center justify-center shrink-0 text-olive-ui"><IcoWhatsApp /></div>
                <div>
                  <p className="font-ui text-sm font-normal text-gray-900">WhatsApp</p>
                  <p className="font-ui text-xs text-olive-ui mt-0.5">Sent to the customer's phone number via WhatsApp</p>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-sunken rounded-card p-4">
            <p className="font-ui text-xs text-olive-ui leading-relaxed">
              These settings control messages sent to customers. Staff notifications are configured separately in Team settings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
