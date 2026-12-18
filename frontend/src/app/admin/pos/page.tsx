"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Spinner, ErrorMsg } from "@/components/admin/ui";
import { PhoneInput } from "@/components/PhoneInput";

interface SizeVariant { size: string; stock: number; }
interface Category { id: number; name: string; isActive: boolean; }
interface Product {
  id: number; categoryId: number; name: string;
  price: number; stock: number; imageUrls: string[]; isActive: boolean;
  sizeVariants?: SizeVariant[];
}
interface CartItem { key: string; product: Product; size?: string; quantity: number; }

export default function PosPage() {
  const router = useRouter();
  const [products, setProducts]       = useState<Product[]>([]);
  const [categories, setCategories]   = useState<Category[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState("");
  const [search, setSearch]           = useState("");
  const [catFilter, setCatFilter]     = useState<number | null>(null);
  const [sizePicker, setSizePicker]   = useState<Product | null>(null);
  const [cart, setCart]               = useState<CartItem[]>([]);
  const [customerName, setCustomerName]   = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"Card" | "Link">("Link");
  const [paymentLink, setPaymentLink]     = useState<string | null>(null);
  const [discountType, setDiscountType]   = useState<"none" | "percentage" | "fixed">("none");
  const [discountValue, setDiscountValue] = useState("");
  const [notes, setNotes]                 = useState("");
  const [submitting, setSubmitting]       = useState(false);
  const [submitError, setSubmitError]     = useState("");
  const [success, setSuccess]             = useState<{ id: number } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      api.get<Product[]>("/api/products/admin/all"),
      api.get<Category[]>("/api/categories/admin/all"),
    ]).then(([p, c]) => {
      setProducts(p.filter(x => x.isActive));
      setCategories(c.filter(x => x.isActive !== false));
    }).catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredProducts = products.filter(p => {
    const matchesCat = catFilter === null || p.categoryId === catFilter;
    const matchesSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  function addToCart(product: Product, size?: string) {
    const key = `${product.id}-${size ?? "ns"}`;
    setCart(prev => {
      const existing = prev.find(i => i.key === key);
      if (existing) {
        const maxStock = size && product.sizeVariants
          ? (product.sizeVariants.find(v => v.size === size)?.stock ?? 0)
          : product.stock;
        if (existing.quantity >= maxStock) return prev;
        return prev.map(i => i.key === key ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { key, product, size, quantity: 1 }];
    });
    setSizePicker(null);
  }

  function handleProductClick(product: Product) {
    if (product.sizeVariants && product.sizeVariants.length > 0) { setSizePicker(product); }
    else { if (product.stock <= 0) return; addToCart(product); }
  }

  function setQty(key: string, qty: number) {
    if (qty <= 0) setCart(prev => prev.filter(i => i.key !== key));
    else setCart(prev => prev.map(i => i.key === key ? { ...i, quantity: qty } : i));
  }

  const subtotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const discountAmount = (() => {
    const v = parseFloat(discountValue) || 0;
    if (discountType === "percentage") return Math.round(subtotal * v / 100 * 1000) / 1000;
    if (discountType === "fixed") return Math.min(v, subtotal);
    return 0;
  })();
  const total = subtotal - discountAmount;

  async function placeOrder() {
    if (cart.length === 0) return;
    setSubmitting(true); setSubmitError("");
    try {
      const res = await api.post<{ id: number }>("/api/orders/pos", {
        customerName: customerName || null, customerEmail: customerEmail || null,
        customerPhone: customerPhone || null, paymentMethod, notes: notes || null,
        items: cart.map(i => ({ productId: i.product.id, quantity: i.quantity, size: i.size ?? null })),
        discountType, discountValue: parseFloat(discountValue) || 0,
      });
      if (paymentMethod === "Link") {
        const returnUrl = `${window.location.origin}/payment-callback`;
        const initiated = await api.post<{ redirectUrl: string }>(
          `/api/payment/order/${res.id}/initiate?returnUrl=${encodeURIComponent(returnUrl)}`
        );
        setPaymentLink(initiated.redirectUrl);
      }
      setSuccess({ id: res.id });
      setCart([]);
      setCustomerName(""); setCustomerEmail(""); setCustomerPhone("");
      setDiscountType("none"); setDiscountValue(""); setNotes("");
    } catch (e: unknown) {
      setSubmitError(e instanceof Error ? e.message : "Failed to place order.");
    } finally { setSubmitting(false); }
  }

  function newOrder() { setSuccess(null); setPaymentLink(null); searchRef.current?.focus(); }

  if (loading) return <Spinner />;
  if (error) return <ErrorMsg message={error} />;

  return (
    <div className="flex gap-0 h-[calc(100vh-4rem)] lg:h-[calc(100vh-5rem)] -m-6 lg:-m-8">

      {/* Left: Product browser */}
      <div className="flex-1 flex flex-col min-w-0 border-r border-black/5 bg-white">
        <div className="p-4 border-b border-black/5 space-y-3">
          <input ref={searchRef} type="text" placeholder="Search products…" value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full border border-black/10 rounded-tight px-3 py-2 text-sm focus:outline-none focus:border-accent/60" />
          <div className="flex gap-1.5 flex-wrap">
            <button onClick={() => setCatFilter(null)}
              className={`font-ui px-3 py-1 rounded-pill text-xs font-normal transition ${catFilter === null ? "bg-accent text-white" : "bg-sunken text-gray-600 hover:bg-black/10"}`}>
              All
            </button>
            {categories.map(c => (
              <button key={c.id} onClick={() => setCatFilter(c.id)}
                className={`font-ui px-3 py-1 rounded-pill text-xs font-normal transition ${catFilter === c.id ? "bg-accent text-white" : "bg-sunken text-gray-600 hover:bg-black/10"}`}>
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {filteredProducts.length === 0 ? (
            <p className="text-center text-gray-400 text-sm mt-12">No products found.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredProducts.map(p => {
                const totalStock = p.sizeVariants ? p.sizeVariants.reduce((s, v) => s + v.stock, 0) : p.stock;
                const outOfStock = totalStock <= 0;
                return (
                  <button key={p.id} onClick={() => handleProductClick(p)} disabled={outOfStock}
                    className={`relative text-left rounded-card border transition group ${
                      outOfStock ? "opacity-40 cursor-not-allowed border-black/5" : "border-black/5 hover:border-accent/50 hover:shadow-sm active:scale-[0.98]"
                    }`}>
                    <div className="aspect-square rounded-t-card overflow-hidden bg-sunken">
                      {p.imageUrls[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrls[0]} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-gray-300">
                            <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="font-ui text-xs font-normal text-gray-800 leading-tight line-clamp-2">{p.name}</p>
                      <p className="font-ui text-xs text-accent font-normal mt-1">{p.price.toFixed(3)} KWD</p>
                      {p.sizeVariants ? (
                        <p className="font-ui text-[10px] text-gray-400 mt-0.5">Pick size</p>
                      ) : (
                        <p className="font-ui text-[10px] text-gray-400 mt-0.5">{p.stock} in stock</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Order panel */}
      <div className="w-80 xl:w-96 flex flex-col bg-white">
        {success ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center mb-4">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-accent">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h2 className="font-display text-lg font-normal text-gray-800 mb-1">
              {paymentLink ? "Payment Link Ready" : "Order Placed"}
            </h2>
            <p className="font-ui text-sm text-gray-500 mb-4">
              Order #{String(success.id).padStart(6, "0")}
              {paymentLink ? " — awaiting payment" : " confirmed"}
            </p>
            {paymentLink && (
              <div className="w-full mb-4 text-left">
                <p className="font-ui text-xs text-gray-400 mb-1.5">Share this link with the customer</p>
                <div className="flex gap-2">
                  <input readOnly value={paymentLink}
                    className="flex-1 min-w-0 border border-black/10 rounded-tight px-2.5 py-1.5 text-xs text-gray-700 bg-sunken focus:outline-none" />
                  <button onClick={() => navigator.clipboard.writeText(paymentLink)}
                    className="shrink-0 font-ui px-3 py-1.5 bg-ink text-white rounded-tight text-xs hover:opacity-90 transition">
                    Copy
                  </button>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2 w-full">
              <button onClick={newOrder}
                className="font-ui w-full bg-accent text-white rounded-pill py-2.5 text-sm font-normal hover:opacity-90 transition">
                New Order
              </button>
              <button onClick={() => router.push("/admin/shop")}
                className="font-ui w-full border border-black/10 text-gray-600 rounded-pill py-2.5 text-sm hover:bg-sunken transition">
                View in Orders
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="px-4 py-3 border-b border-black/5 flex items-center justify-between">
              <h2 className="font-ui text-sm font-normal text-gray-800">Current Order</h2>
              {cart.length > 0 && (
                <button onClick={() => setCart([])} className="font-ui text-xs text-danger hover:text-danger/70 transition">Clear</button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-gray-300">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
                    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 01-8 0" />
                  </svg>
                  <p className="font-ui text-xs mt-2">Tap a product to add</p>
                </div>
              ) : (
                <ul className="divide-y divide-black/5">
                  {cart.map(item => (
                    <li key={item.key} className="flex items-center gap-3 px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-ui text-xs font-normal text-gray-800 leading-tight truncate">{item.product.name}</p>
                        {item.size && <p className="font-ui text-[10px] text-gray-400">Size: {item.size}</p>}
                        <p className="font-ui text-xs text-accent mt-0.5">{(item.product.price * item.quantity).toFixed(3)} KWD</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button onClick={() => setQty(item.key, item.quantity - 1)} className="w-6 h-6 rounded-tight border border-black/10 text-gray-500 hover:bg-sunken text-xs flex items-center justify-center transition">−</button>
                        <span className="w-6 text-center font-ui text-xs font-normal">{item.quantity}</span>
                        <button onClick={() => setQty(item.key, item.quantity + 1)} className="w-6 h-6 rounded-tight border border-black/10 text-gray-500 hover:bg-sunken text-xs flex items-center justify-center transition">+</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {cart.length > 0 && (
                <div className="px-4 py-3 border-t border-black/5">
                  <p className="font-ui text-xs text-gray-500 mb-2 font-normal">Discount</p>
                  <div className="flex gap-1.5 mb-2">
                    {(["none", "percentage", "fixed"] as const).map(t => (
                      <button key={t} onClick={() => { setDiscountType(t); setDiscountValue(""); }}
                        className={`font-ui flex-1 py-1 rounded-tight text-xs transition ${discountType === t ? "bg-accent text-white" : "bg-sunken text-gray-600 hover:bg-black/10"}`}>
                        {t === "none" ? "None" : t === "percentage" ? "%" : "KWD"}
                      </button>
                    ))}
                  </div>
                  {discountType !== "none" && (
                    <input type="number" min="0"
                      placeholder={discountType === "percentage" ? "e.g. 10" : "e.g. 2.000"}
                      value={discountValue} onChange={e => setDiscountValue(e.target.value)}
                      className="w-full border border-black/10 rounded-tight px-3 py-1.5 text-xs focus:outline-none focus:border-accent/60" />
                  )}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-black/5 p-4 space-y-3">
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-gray-500">
                    <span>Subtotal</span><span>{subtotal.toFixed(3)} KWD</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-danger">
                      <span>Discount</span><span>−{discountAmount.toFixed(3)} KWD</span>
                    </div>
                  )}
                  <div className="flex justify-between font-normal text-gray-800 text-sm pt-1 border-t border-black/5">
                    <span>Total</span><span>{total.toFixed(3)} KWD</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <input type="text" placeholder="Customer name (optional)" value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    className="font-ui w-full border border-black/10 rounded-tight px-3 py-1.5 text-xs focus:outline-none focus:border-accent/60" />
                  <PhoneInput label="" value={customerPhone} onChange={setCustomerPhone} placeholder="+965 XXXX XXXX" className="w-full" inputClassName="text-xs py-1.5" />
                  <input type="email" placeholder="Email for receipt (optional)" value={customerEmail}
                    onChange={e => setCustomerEmail(e.target.value)}
                    className="font-ui w-full border border-black/10 rounded-tight px-3 py-1.5 text-xs focus:outline-none focus:border-accent/60" />
                </div>

                <div className="flex gap-2">
                  {(["Link", "Card"] as const).map(m => (
                    <button key={m} onClick={() => setPaymentMethod(m)}
                      className={`font-ui flex-1 py-2 rounded-pill text-sm font-normal transition ${paymentMethod === m ? "bg-ink text-white" : "border border-black/10 text-gray-600 hover:bg-sunken"}`}>
                      {m}
                    </button>
                  ))}
                </div>

                <input type="text" placeholder="Notes (optional)" value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="font-ui w-full border border-black/10 rounded-tight px-3 py-1.5 text-xs focus:outline-none focus:border-accent/60" />

                {submitError && <p className="font-ui text-xs text-danger">{submitError}</p>}

                <button onClick={placeOrder} disabled={submitting}
                  className="font-ui w-full bg-accent text-white rounded-pill py-3 text-sm font-normal hover:opacity-90 transition disabled:opacity-50">
                  {submitting
                    ? (paymentMethod === "Link" ? "Generating link…" : "Placing…")
                    : paymentMethod === "Link"
                      ? `Generate Link · ${total.toFixed(3)} KWD`
                      : `Charge ${total.toFixed(3)} KWD · ${paymentMethod}`
                  }
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {sizePicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setSizePicker(null)}>
          <div className="bg-white rounded-card p-5 w-72 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-display text-sm font-normal text-gray-800 mb-1">{sizePicker.name}</h3>
            <p className="font-ui text-xs text-gray-400 mb-4">Select a size</p>
            <div className="grid grid-cols-3 gap-2">
              {sizePicker.sizeVariants!.map(v => (
                <button key={v.size} disabled={v.stock <= 0} onClick={() => addToCart(sizePicker, v.size)}
                  className={`py-2 rounded-tight border font-ui text-sm font-normal transition ${
                    v.stock <= 0 ? "opacity-30 cursor-not-allowed border-black/5 text-gray-400" : "border-black/10 text-gray-700 hover:border-accent hover:text-accent"
                  }`}>
                  {v.size}
                  <span className="block text-[9px] text-gray-400">{v.stock} left</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
