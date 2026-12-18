"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getCart, removeFromCart, updateQty, clearCart, cartTotal, CartItem } from "@/lib/cart";
import { api } from "@/lib/api";
import { getClientUser } from "@/lib/auth.client";
import { PhoneInput } from "@/components/PhoneInput";

type Step = "review" | "details";

interface PromoResult {
  code: string; discountAmount: number; finalAmount: number; type: string;
}
interface GiftCardResult {
  code: string; appliedAmount: number; remainingBalance: number;
}

const INPUT = "w-full font-ui border border-black/[0.09] px-4 py-3 focus:outline-none focus:border-brand/60 bg-sunken transition placeholder-gray-400";
const LABEL = "block font-ui text-xs font-normal text-gray-500 mb-1.5 uppercase tracking-wide";

export default function CartPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [step, setStep] = useState<Step>("review");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [promoInput, setPromoInput] = useState("");
  const [promoApplying, setPromoApplying] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [promo, setPromo] = useState<PromoResult | null>(null);

  const [giftInput, setGiftInput] = useState("");
  const [giftApplying, setGiftApplying] = useState(false);
  const [giftError, setGiftError] = useState("");
  const [giftCard, setGiftCard] = useState<GiftCardResult | null>(null);

  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [form, setForm] = useState({
    customerName: "", phone: "", email: "",
    deliveryOption: "Pickup", deliveryAddress: "", notes: "",
  });

  const refresh = useCallback(() => setItems(getCart()), []);
  useEffect(() => {
    refresh();
    const user = getClientUser();
    if (user) {
      setForm(f => ({
        ...f,
        customerName: f.customerName || user.name,
        email: f.email || user.email,
      }));
    }
  }, [refresh]);

  function handleRemove(productId: number, size?: string) { removeFromCart(productId, size); setPromo(null); setGiftCard(null); refresh(); }
  function handleQty(productId: number, qty: number, size?: string) { updateQty(productId, qty, size); setPromo(null); setGiftCard(null); refresh(); }

  async function applyPromo() {
    if (!promoInput.trim()) return;
    setPromoApplying(true); setPromoError(""); setPromo(null);
    try {
      const res = await api.post<{
        valid: boolean; error?: string;
        code?: string; type?: string; discountAmount?: number; finalAmount?: number;
      }>("/api/discount-codes/validate", { code: promoInput.trim(), orderAmount: cartTotal(items) });
      if (!res.valid) { setPromoError(res.error ?? "Invalid code."); }
      else { setPromo({ code: res.code!, type: res.type!, discountAmount: res.discountAmount!, finalAmount: res.finalAmount! }); }
    } catch { setPromoError("Could not apply code."); }
    finally { setPromoApplying(false); }
  }

  async function applyGiftCard() {
    if (!giftInput.trim()) return;
    setGiftApplying(true); setGiftError(""); setGiftCard(null);
    try {
      const res = await api.post<{
        valid: boolean; error?: string;
        code?: string; appliedAmount?: number; remainingBalance?: number;
      }>("/api/gift-cards/validate", { code: giftInput.trim(), orderAmount: cartTotal(items) });
      if (!res.valid) { setGiftError(res.error ?? "Invalid gift card."); }
      else { setGiftCard({ code: res.code!, appliedAmount: res.appliedAmount!, remainingBalance: res.remainingBalance! }); }
    } catch { setGiftError("Could not apply gift card."); }
    finally { setGiftApplying(false); }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setError("");
    try {
      const payload = {
        items: items.map(i => ({ productId: i.productId, quantity: i.quantity, size: i.size ?? null })),
        customerName: form.customerName,
        customerPhone: form.phone,
        customerEmail: form.email || null,
        deliveryOption: form.deliveryOption,
        deliveryAddress: form.deliveryOption === "Delivery" ? form.deliveryAddress : null,
        notes: form.notes || null,
        discountCode: promo?.code ?? null,
        giftCardCode: giftCard?.code ?? null,
      };
      const result = await api.post<{ id: number }>("/api/orders", payload);
      const oid = result.id;
      const origin = window.location.origin;
      const payResult = await api.post<{ redirectUrl: string }>(
        `/api/payment/order/${oid}/initiate?returnUrl=${encodeURIComponent(origin + "/payment-callback")}`
      );
      clearCart();
      window.location.href = payResult.redirectUrl;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Order failed.");
      setSubmitting(false);
    }
  }

  const total = cartTotal(items);
  const deliveryFee = form.deliveryOption === "Delivery" ? 2.000 : 0;
  const finalTotal = Math.max(0, total - (promo?.discountAmount ?? 0) - (giftCard?.appliedAmount ?? 0)) + deliveryFee;

  const OrderSummary = () => (
    <div className="border border-black/[0.07] px-6 py-4 space-y-2 mb-6 bg-sunken">
      {(promo || giftCard || deliveryFee > 0) && (
        <div className="flex justify-between">
          <span className="font-ui text-sm text-gray-500">Subtotal</span>
          <span className="font-ui text-sm text-gray-600">{total.toFixed(3)} KWD</span>
        </div>
      )}
      {promo && (
        <div className="flex justify-between">
          <span className="font-ui text-sm text-brand">Discount ({promo.code})</span>
          <span className="font-ui text-sm text-brand">−{promo.discountAmount.toFixed(3)} KWD</span>
        </div>
      )}
      {giftCard && (
        <div className="flex justify-between">
          <span className="font-ui text-sm text-olive-ui">Gift Card ({giftCard.code})</span>
          <span className="font-ui text-sm text-olive-ui">−{giftCard.appliedAmount.toFixed(3)} KWD</span>
        </div>
      )}
      {deliveryFee > 0 && (
        <div className="flex justify-between">
          <span className="font-ui text-sm text-gray-500">Delivery</span>
          <span className="font-ui text-sm text-gray-600">+{deliveryFee.toFixed(3)} KWD</span>
        </div>
      )}
      <div className="flex justify-between pt-2 border-t border-black/[0.06]">
        <span className="font-display font-normal uppercase text-gray-700" style={{ fontSize: 15, letterSpacing: 1 }}>Total</span>
        <span className="font-display font-normal text-brand" style={{ fontSize: 22 }}>{finalTotal.toFixed(3)} KWD</span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-page py-16 px-6">
      <div className="max-w-2xl mx-auto">

        <h1 className="font-display font-normal uppercase text-ink leading-none mb-10" style={{ fontSize: "clamp(2.5rem, 6vw, 4rem)" }}>
          Your Cart
        </h1>

        {items.length === 0 ? (
          <div className="text-center py-24">
            <p className="font-ui text-gray-400 mb-6" style={{ fontSize: 17 }}>Your cart is empty.</p>
            <button
              onClick={() => router.push("/shop")}
              className="font-display font-normal uppercase text-white px-10 py-4 hover:opacity-90 transition bg-brand"
              style={{ fontSize: 17, letterSpacing: 1, borderRadius: 0 }}
            >
              Browse Shop
            </button>
          </div>
        ) : step === "review" ? (
          <div>
            {/* Cart items */}
            <div className="border border-black/[0.07] divide-y divide-black/[0.06] mb-6">
              {items.map(item => (
                <div key={`${item.productId}-${item.size ?? ""}`} className="flex items-center gap-5 p-5">
                  <div className="w-20 h-20 flex-shrink-0 overflow-hidden bg-sunken">
                    {item.imageUrl
                      ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      : <div className="w-full h-full bg-sunken" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-normal uppercase leading-tight mb-1 text-brand" style={{ fontSize: 17 }}>{item.name}</p>
                    <p className="font-ui text-gray-500" style={{ fontSize: 14 }}>
                      {item.size && <span className="inline-block bg-sunken px-1.5 mr-1.5 text-gray-600">{item.size}</span>}
                      {item.price.toFixed(3)} KWD ea.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleQty(item.productId, item.quantity - 1, item.size)} className="w-8 h-8 border border-black/[0.09] hover:bg-sunken transition font-ui text-base">−</button>
                    <span className="w-6 text-center font-ui" style={{ fontSize: 15 }}>{item.quantity}</span>
                    <button onClick={() => handleQty(item.productId, item.quantity + 1, item.size)} className="w-8 h-8 border border-black/[0.09] hover:bg-sunken transition font-ui text-base">+</button>
                  </div>
                  <p className="font-ui font-medium w-24 text-right text-brand" style={{ fontSize: 15 }}>{(item.price * item.quantity).toFixed(3)}</p>
                  <button onClick={() => handleRemove(item.productId, item.size)} className="text-gray-300 hover:text-brand transition text-xl ml-1">×</button>
                </div>
              ))}
            </div>

            {/* Promo code */}
            <div className="mb-4">
              {promo ? (
                <div className="flex items-center justify-between border border-black/[0.07] px-4 py-3 bg-sunken">
                  <div>
                    <span className="font-ui text-sm font-medium uppercase tracking-wide text-brand">{promo.code}</span>
                    <span className="font-ui text-sm ml-2 text-brand">
                      −{promo.discountAmount.toFixed(3)} KWD {promo.type === "Percentage" ? "off" : ""}
                    </span>
                  </div>
                  <button onClick={() => { setPromo(null); setPromoInput(""); }} className="font-ui text-xs underline text-brand">Remove</button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={promoInput}
                    onChange={e => { setPromoInput(e.target.value.toUpperCase()); setPromoError(""); }}
                    onKeyDown={e => e.key === "Enter" && (e.preventDefault(), applyPromo())}
                    placeholder="Promo code"
                    className={INPUT}
                    style={{ fontSize: 15 }}
                  />
                  <button
                    onClick={applyPromo}
                    disabled={promoApplying || !promoInput.trim()}
                    className="font-display font-normal uppercase text-white px-6 hover:opacity-90 transition disabled:opacity-40 whitespace-nowrap bg-brand"
                    style={{ fontSize: 15, letterSpacing: 1, borderRadius: 0 }}
                  >
                    {promoApplying ? "…" : "Apply"}
                  </button>
                </div>
              )}
              {promoError && <p className="font-ui text-sm text-red-500 mt-1">{promoError}</p>}
            </div>

            {/* Gift card */}
            <div className="mb-6">
              {giftCard ? (
                <div className="flex items-center justify-between border border-black/[0.07] px-4 py-3 bg-sunken">
                  <div>
                    <span className="font-ui text-sm font-medium uppercase tracking-wide text-olive-ui">{giftCard.code}</span>
                    <span className="font-ui text-sm ml-2 text-olive-ui">−{giftCard.appliedAmount.toFixed(3)} KWD gift card</span>
                  </div>
                  <button onClick={() => { setGiftCard(null); setGiftInput(""); }} className="font-ui text-xs underline text-olive-ui">Remove</button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={giftInput}
                    onChange={e => { setGiftInput(e.target.value.toUpperCase()); setGiftError(""); }}
                    onKeyDown={e => e.key === "Enter" && (e.preventDefault(), applyGiftCard())}
                    placeholder="Gift card code"
                    className={INPUT}
                    style={{ fontSize: 15 }}
                  />
                  <button
                    onClick={applyGiftCard}
                    disabled={giftApplying || !giftInput.trim()}
                    className="font-display font-normal uppercase text-white px-6 hover:opacity-90 transition disabled:opacity-40 whitespace-nowrap bg-accent"
                    style={{ fontSize: 15, letterSpacing: 1, borderRadius: 0 }}
                  >
                    {giftApplying ? "…" : "Apply"}
                  </button>
                </div>
              )}
              {giftError && <p className="font-ui text-sm text-red-500 mt-1">{giftError}</p>}
            </div>

            <OrderSummary />

            {(() => {
              const maxPickup = Math.max(...items.map(i => i.pickupReadyHours ?? 24));
              return (
                <p className="font-ui text-gray-400 text-center mb-4" style={{ fontSize: 14 }}>
                  Pickup ready in {maxPickup}h · Delivery in 48h
                </p>
              );
            })()}

            <button
              onClick={() => setStep("details")}
              className="w-full font-display font-normal uppercase text-white py-4 hover:opacity-90 transition bg-brand"
              style={{ fontSize: 18, letterSpacing: 1, borderRadius: 0 }}
            >
              Proceed to Checkout
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="border border-black/[0.07] p-6 space-y-5 bg-page">
              <h2 className="font-display font-normal uppercase text-ink" style={{ fontSize: 22, letterSpacing: 1 }}>Your Details</h2>

              <div>
                <label className={LABEL}>Full Name *</label>
                <input required value={form.customerName} onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))} className={INPUT} style={{ fontSize: 15 }} />
              </div>

              <PhoneInput required label="Phone" value={form.phone} onChange={v => setForm(f => ({ ...f, phone: v }))} />

              <div>
                <label className={LABEL}>Email *</label>
                <input required type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className={INPUT} style={{ fontSize: 15 }} />
              </div>

              {/* Custom delivery dropdown */}
              <div>
                <label className={LABEL}>Delivery</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setDeliveryOpen(o => !o)}
                    className="w-full flex items-center justify-between border border-black/[0.09] px-4 py-3 bg-sunken text-left font-ui focus:outline-none focus:border-brand/60 transition"
                    style={{ fontSize: 15, borderRadius: 0 }}
                  >
                    <span>{form.deliveryOption === "Pickup" ? "Pickup from studio" : "Delivery"}</span>
                    <span className="text-gray-400 ml-2">{deliveryOpen ? "▲" : "▼"}</span>
                  </button>
                  {deliveryOpen && (
                    <div className="absolute top-full left-0 right-0 z-10 border border-black/[0.09] border-t-0 bg-page shadow-card">
                      {[{ value: "Pickup", label: "Pickup from studio" }, { value: "Delivery", label: "Delivery" }].map(opt => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => { setForm(f => ({ ...f, deliveryOption: opt.value })); setDeliveryOpen(false); }}
                          className={`w-full text-left px-4 py-3 font-ui hover:bg-sunken transition${form.deliveryOption === opt.value ? " bg-sunken" : ""}`}
                          style={{ fontSize: 15 }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {form.deliveryOption === "Delivery" && (
                <div>
                  <label className={LABEL}>Delivery Address *</label>
                  <input required value={form.deliveryAddress} onChange={e => setForm(f => ({ ...f, deliveryAddress: e.target.value }))} className={INPUT} style={{ fontSize: 15 }} />
                </div>
              )}

              <div>
                <label className={LABEL}>Notes (optional)</label>
                <textarea rows={3} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className={`${INPUT} resize-none`} style={{ fontSize: 15 }} />
              </div>
            </div>

            <OrderSummary />

            {error && <p className="font-ui text-sm text-red-600">{error}</p>}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep("review")}
                className="flex-1 font-display font-normal uppercase text-gray-600 py-4 border border-black/[0.09] hover:border-brand/40 transition"
                style={{ fontSize: 16, letterSpacing: 1, borderRadius: 0 }}
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 font-display font-normal uppercase text-white py-4 hover:opacity-90 transition disabled:opacity-50 bg-brand"
                style={{ fontSize: 16, letterSpacing: 1, borderRadius: 0 }}
              >
                {submitting ? "Redirecting…" : "Proceed to Payment"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
