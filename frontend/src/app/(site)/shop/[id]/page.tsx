"use client";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { addToCart } from "@/lib/cart";
import { mediaUrl } from "@/lib/media";
import { PhoneInput } from "@/components/PhoneInput";


interface SizeVariant { size: string; stock: number; }
interface Product {
  id: number; name: string;
  description: string; price: number; compareAtPrice?: number;
  stock: number; imageUrls: string[];
  category: string; sku?: string;
  sizeVariants?: SizeVariant[];
  slug?: string;
  pickupReadyHours?: number;
}

interface InquiryForm { name: string; email: string; phone: string; message: string; }
const EMPTY_FORM: InquiryForm = { name: "", email: "", phone: "", message: "" };
const INPUT = "w-full font-ui text-sm bg-bg-sunken border border-black/[0.09] px-3 py-2.5 focus:outline-none focus:border-text-brand/60 focus:bg-bg-page transition";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct]       = useState<Product | null>(null);
  const [related, setRelated]       = useState<Product[]>([]);
  const [loading, setLoading]       = useState(true);
  const [qty, setQty]               = useState(1);
  const [added, setAdded]           = useState(false);
  const [imgIdx, setImgIdx]         = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  const [inquiryOpen, setInquiryOpen]   = useState(false);
  const [form, setForm]                 = useState<InquiryForm>(EMPTY_FORM);
  const [submitting, setSubmitting]     = useState(false);
  const [submitted, setSubmitted]       = useState(false);
  const [submitError, setSubmitError]   = useState("");

  useEffect(() => {
    setLoading(true);
    setImgIdx(0);
    setSelectedSize(null);
    api.get<Product>(`/api/products/${id}`)
      .then(p => {
        setProduct(p);
        api.get<Product[]>("/api/products").then(all => {
          setRelated(all.filter(r => r.id !== p.id).slice(0, 4));
        }).catch(() => {});
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const hasSizes      = !!product?.sizeVariants?.length;
  const availableSizes = product?.sizeVariants?.filter(sv => sv.stock > 0) ?? [];
  const selectedVariant = selectedSize ? product?.sizeVariants?.find(sv => sv.size === selectedSize) : null;
  const maxQty  = hasSizes ? (selectedVariant?.stock ?? 0) : (product?.stock ?? 0);
  const inStock = hasSizes ? availableSizes.length > 0 : (product?.stock ?? 0) > 0;
  const canAdd  = inStock && (!hasSizes || selectedSize !== null);

  function handleAdd() {
    if (!product || !canAdd) return;
    addToCart({
      productId: product.id,
      name: selectedSize ? `${product.name} — ${selectedSize}` : product.name,
      price: product.price,
      quantity: qty,
      imageUrl: product.imageUrls[0] ?? null,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  async function handleInquiry(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setSubmitting(true); setSubmitError("");
    try {
      await api.post("/api/product-inquiries", {
        productId: product.id,
        productName: product.name,
        customerName: form.name,
        customerEmail: form.email,
        customerPhone: form.phone,
        message: form.message,
      });
      setSubmitted(true);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return (
    <div className="min-h-screen grid lg:grid-cols-2 animate-pulse">
      <div className="bg-bg-sunken min-h-[50vh]" />
      <div className="p-12 space-y-6">
        <div className="h-4 bg-bg-sunken w-1/4" />
        <div className="h-12 bg-bg-sunken w-3/4" />
        <div className="h-4 bg-bg-sunken w-full" />
        <div className="h-4 bg-bg-sunken w-2/3" />
        <div className="h-10 bg-bg-sunken w-1/3" />
      </div>
    </div>
  );

  if (!product) return (
    <div className="text-center py-32">
      <p className="font-display font-normal uppercase text-ink/30 text-2xl mb-4">Product not found</p>
      <Link href="/shop" className="font-ui text-sm text-text-brand hover:underline">Back to Shop</Link>
    </div>
  );

  const cover = mediaUrl(product.imageUrls[imgIdx]);

  return (
    <div className="bg-bg-page">

      {/* ── Main two-col ─────────────────────────────────────────── */}
      <section className="lg:grid lg:grid-cols-[55%_45%] min-h-screen">

        {/* Left — image */}
        <div className="relative bg-bg-sunken min-h-[60vw] lg:min-h-0 lg:sticky lg:top-0 lg:h-screen flex flex-col">
          <div className="flex-1 overflow-hidden flex items-center justify-center p-10">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt={product.name} className="max-w-full max-h-full object-contain" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <svg width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1" viewBox="0 0 24 24" className="text-ink/20">
                  <rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/>
                  <path d="m21 15-5-5L5 21"/>
                </svg>
              </div>
            )}
          </div>

          {/* Thumbnails */}
          {product.imageUrls.length > 1 && (
            <div className="flex gap-2 p-4 overflow-x-auto bg-bg-page">
              {product.imageUrls.map((url, i) => (
                <button key={i} onClick={() => setImgIdx(i)}
                  className={`flex-shrink-0 w-16 h-16 overflow-hidden border-2 transition ${imgIdx === i ? "border-text-brand" : "border-transparent opacity-50 hover:opacity-75"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(url) ?? undefined} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right — info */}
        <div className="flex flex-col px-10 lg:px-14 py-12 lg:py-16 gap-7 lg:overflow-y-auto lg:h-screen">

          {/* Back link */}
          <button onClick={() => router.back()}
            className="self-start font-ui text-sm text-ink/40 hover:text-ink flex items-center gap-1.5 transition">
            {"←"} Back to Shop
          </button>

          {/* Category + Name */}
          <div>
            <p className="font-ui text-xs font-normal text-text-brand uppercase tracking-widest mb-3">
              {product.category}
            </p>
            <h1
              className="font-display font-normal uppercase text-ink leading-none mb-5"
              style={{ fontSize: "clamp(2rem, 4vw, 3.2rem)" }}
            >
              {product.name}
            </h1>
            <p className="font-ui text-base text-ink/60 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-4">
            <span
              className="font-display font-normal text-ink"
              style={{ fontSize: "clamp(1.8rem, 3vw, 2.5rem)" }}
            >
              {product.price.toFixed(3)} KWD
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="font-ui text-lg text-ink/40 line-through">
                {product.compareAtPrice.toFixed(3)} KWD
              </span>
            )}
          </div>

          {/* Stock status */}
          {inStock ? (
            <p className="font-ui text-sm font-normal text-text-accent">
              {(!hasSizes && product.stock <= 5) ? `Only ${product.stock} left` : "In stock"}
            </p>
          ) : (
            <p className="font-ui text-sm font-normal text-text-danger">Out of stock</p>
          )}

          {/* Fulfillment time */}
          <div className="flex items-center gap-2 font-ui text-sm text-ink/40">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="8" cy="8" r="6.5"/><path d="M8 4.5V8l2.5 1.5"/>
            </svg>
            <span>Pickup in {product.pickupReadyHours ?? 24}h</span>
            <span className="text-ink/20">·</span>
            <span>Delivery in 48h</span>
          </div>

          {/* Size selector */}
          {hasSizes && (
            <div>
              <p className="font-ui text-xs font-normal uppercase tracking-wide text-ink/50 mb-2.5">
                Size {selectedSize && <span className="text-text-brand normal-case">{" — "}{selectedSize}</span>}
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizeVariants!.map(sv => {
                  const outOfSize = sv.stock === 0;
                  const isSelected = selectedSize === sv.size;
                  return (
                    <button key={sv.size} disabled={outOfSize}
                      onClick={() => { setSelectedSize(sv.size); setQty(1); }}
                      className={`w-11 h-11 border font-ui text-sm font-normal transition
                        ${isSelected ? "border-text-brand bg-text-brand text-white" : "border-black/[0.09] text-ink/70 hover:border-text-brand/40"}
                        ${outOfSize ? "opacity-30 cursor-not-allowed line-through" : ""}`}>
                      {sv.size}
                    </button>
                  );
                })}
              </div>
              {selectedVariant && (
                <p className="font-ui text-xs text-text-brand mt-2">
                  {selectedVariant.stock <= 5 ? `Only ${selectedVariant.stock} left in this size` : "In stock"}
                </p>
              )}
            </div>
          )}

          {/* Qty */}
          {inStock && (
            <div className="flex items-center gap-4">
              <span className="font-ui text-sm font-normal text-ink/60 uppercase tracking-wide">Qty</span>
              <div className="flex items-center border border-black/[0.1]">
                <button onClick={() => setQty(q => Math.max(1, q - 1))}
                  className="w-10 h-10 font-ui text-lg text-ink/60 hover:bg-bg-sunken transition flex items-center justify-center">
                  {"−"}
                </button>
                <span className="font-ui text-sm font-normal w-10 text-center border-x border-black/[0.1]">{qty}</span>
                <button onClick={() => setQty(q => Math.min(maxQty, q + 1))}
                  className="w-10 h-10 font-ui text-lg text-ink/60 hover:bg-bg-sunken transition flex items-center justify-center">
                  +
                </button>
              </div>
            </div>
          )}

          {/* CTAs */}
          <div className="flex flex-col gap-3 mt-auto pt-4 border-t border-black/[0.07]">
            <button disabled={!canAdd} onClick={handleAdd}
              className={`w-full font-display font-normal uppercase text-sm tracking-widest py-4 transition ${
                added ? "bg-text-accent text-white" : "bg-text-brand text-white hover:opacity-90"
              } disabled:opacity-40 disabled:cursor-not-allowed`}>
              {added ? "Added to Cart!" :
               !inStock ? "Out of Stock" :
               hasSizes && !selectedSize ? "Select a Size" :
               `Add to Cart — ${(product.price * qty).toFixed(3)} KWD`}
            </button>

            {added && (
              <button onClick={() => router.push("/cart")}
                className="w-full font-display font-normal uppercase text-sm tracking-widest py-4 border border-text-brand text-text-brand hover:bg-text-brand/5 transition">
                View Cart {"→"}
              </button>
            )}

            <button
              onClick={() => { setForm(EMPTY_FORM); setSubmitted(false); setSubmitError(""); setInquiryOpen(true); }}
              className="w-full font-ui text-sm py-3.5 border border-black/[0.09] text-ink/50 hover:border-text-brand/30 hover:text-text-brand transition">
              Ask a Question
            </button>
          </div>
        </div>
      </section>

      {/* ── You might also like ──────────────────────────────────── */}
      {related.length > 0 && (
        <section className="w-[90%] mx-auto py-20">
          <div className="border-t border-black/[0.07] mb-14" />
          <h2
            className="font-display font-normal uppercase text-ink leading-none mb-12"
            style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
          >
            You Might Also Like
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {related.map(p => {
              const img = mediaUrl(p.imageUrls?.[0]);
              const isOnSale = p.compareAtPrice && p.compareAtPrice > p.price;
              return (
                <Link key={p.id} href={`/shop/${p.slug || p.id}`} className="group flex flex-col">
                  <div className="relative w-full aspect-square bg-bg-sunken overflow-hidden mb-4">
                    {isOnSale && (
                      <span className="absolute top-0 left-0 z-10 font-ui font-normal text-xs text-white px-3 py-1 bg-bg-brand">
                        Sale
                      </span>
                    )}
                    {img && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    )}
                  </div>
                  <p className="font-display font-normal uppercase leading-tight mb-1.5" style={{ fontSize: "clamp(0.9rem, 1.3vw, 1.1rem)" }}>
                    {p.name}
                  </p>
                  <div className="flex items-center gap-2 mt-auto">
                    {isOnSale && (
                      <span className="font-ui text-sm text-ink/40 line-through">{p.compareAtPrice!.toFixed(3)}</span>
                    )}
                    <span className="font-ui text-sm text-ink/70">{p.price.toFixed(3)} KWD</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Inquiry modal ────────────────────────────────────────── */}
      {inquiryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-bg-page shadow-card w-full max-w-md">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-black/[0.07]">
              <h2 className="font-display text-lg font-normal text-ink">Ask about this product</h2>
              <button onClick={() => setInquiryOpen(false)}
                className="font-ui text-ink/40 hover:text-ink/70 text-xl leading-none transition">
                {"×"}
              </button>
            </div>

            {submitted ? (
              <div className="px-6 py-10 text-center">
                <div className="w-12 h-12 bg-bg-accent flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-text-brand" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="font-display text-xl font-normal text-ink mb-1">Message sent!</p>
                <p className="font-ui text-sm text-ink/50 mb-6">{"We'll get back to you at "}{form.email}.</p>
                <button onClick={() => setInquiryOpen(false)}
                  className="font-ui font-normal text-sm px-6 py-2.5 bg-text-brand text-white hover:opacity-90 transition">
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquiry} className="px-6 py-5 space-y-4">
                <div className="bg-bg-sunken px-3 py-2 font-ui text-sm text-ink/70 font-normal">{product.name}</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-ui text-xs text-ink/50 mb-1.5 font-normal uppercase tracking-wide">Your name *</label>
                    <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={INPUT} />
                  </div>
                  <PhoneInput label="Phone" value={form.phone} onChange={v => setForm(f => ({ ...f, phone: v }))} />
                </div>
                <div>
                  <label className="block font-ui text-xs text-ink/50 mb-1.5 font-normal uppercase tracking-wide">Email *</label>
                  <input required type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className={INPUT} />
                </div>
                <div>
                  <label className="block font-ui text-xs text-ink/50 mb-1.5 font-normal uppercase tracking-wide">Message *</label>
                  <textarea required rows={4} value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                    placeholder="Ask about size, materials, customization..."
                    className={`${INPUT} resize-none`} />
                </div>
                {submitError && <p className="font-ui text-sm text-text-danger">{submitError}</p>}
                <div className="flex justify-end gap-3 pt-1">
                  <button type="button" onClick={() => setInquiryOpen(false)}
                    className="font-ui text-sm text-ink/50 hover:text-ink/80 transition px-4 py-2">Cancel</button>
                  <button type="submit" disabled={submitting}
                    className="font-ui font-normal text-sm px-5 py-2.5 bg-text-brand text-white hover:opacity-90 disabled:opacity-50 transition">
                    {submitting ? "Sending…" : "Send Message"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
