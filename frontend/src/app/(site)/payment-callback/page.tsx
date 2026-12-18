"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3101";

type Status = "loading" | "success" | "failed" | "cancelled";

function PaymentCallback() {
  const params = useSearchParams();
  const router = useRouter();
  const trackId = params.get("track_id");
  const cancelled = params.get("cancelled");
  const [status, setStatus] = useState<Status>("loading");
  const [orderId, setOrderId] = useState<number | null>(null);

  useEffect(() => {
    if (cancelled === "true" || cancelled === "1") {
      setStatus("cancelled");
      return;
    }

    // DEV bypass: direct confirmation without UPayments
    const confirmed = params.get("confirmed");
    const directOrderId = params.get("order_id");
    if (confirmed === "true" && directOrderId) {
      setOrderId(Number(directOrderId));
      setStatus("success");
      return;
    }

    if (!trackId) {
      setStatus("failed");
      return;
    }

    fetch(`${BASE}/api/payment/callback?track_id=${encodeURIComponent(trackId)}`)
      .then(r => r.json())
      .then((data: { status: string; type?: string; id?: number }) => {
        if (data.status === "confirmed") {
          setOrderId(data.id ?? null);
          setStatus("success");
        } else if (data.status === "cancelled") {
          setStatus("cancelled");
        } else {
          setStatus("failed");
        }
      })
      .catch(() => setStatus("failed"));
  }, [trackId, cancelled, params]);

  if (status === "loading") return (
    <div className="max-w-lg mx-auto text-center py-24">
      <div className="w-12 h-12 border-4 border-brand/30 border-t-brand rounded-full animate-spin mx-auto mb-6" />
      <p className="text-gray-500 text-sm">Confirming your payment…</p>
    </div>
  );

  if (status === "success") return (
    <div className="max-w-lg mx-auto text-center py-20">
      <div className="w-16 h-16 bg-brand/10 flex items-center justify-center mx-auto mb-5">
        <svg className="w-8 h-8 text-brand" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1 className="text-2xl font-normal text-gray-800 mb-2">Order Confirmed</h1>
      {orderId && <p className="text-sm text-gray-400 mb-2">Order #{String(orderId).padStart(6, "0")}</p>}
      <p className="text-sm text-gray-500 mb-8">
        A confirmation email with your invoice has been sent. We&apos;ll be in touch when your order is ready.
      </p>
      <div className="flex gap-3 justify-center">
        <button
          onClick={() => router.push("/shop")}
          className="border border-black/[0.07] text-gray-600 px-5 py-2 text-sm hover:border-brand/30 transition"
        >
          Continue Shopping
        </button>
        <button
          onClick={() => router.push("/account")}
          className="bg-brand text-white px-5 py-2 text-sm hover:bg-brand/80 transition"
        >
          My Orders
        </button>
      </div>
    </div>
  );

  if (status === "cancelled") return (
    <div className="max-w-lg mx-auto text-center py-20">
      <div className="w-16 h-16 bg-sunken flex items-center justify-center mx-auto mb-5">
        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>
      <h1 className="text-xl font-normal text-gray-700 mb-2">Payment Cancelled</h1>
      <p className="text-sm text-gray-500 mb-8">Your order has not been placed. Your cart items are still saved.</p>
      <button
        onClick={() => router.push("/cart")}
        className="bg-brand text-white px-6 py-2.5 text-sm hover:bg-brand/80 transition"
      >
        Back to Cart
      </button>
    </div>
  );

  return (
    <div className="max-w-lg mx-auto text-center py-20">
      <div className="w-16 h-16 bg-danger/10 flex items-center justify-center mx-auto mb-5">
        <svg className="w-8 h-8 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h1 className="text-xl font-normal text-gray-700 mb-2">Payment Failed</h1>
      <p className="text-sm text-gray-500 mb-8">
        Something went wrong with your payment. Your order has not been charged. Please try again.
      </p>
      <div className="flex gap-3 justify-center">
        <button
          onClick={() => router.push("/cart")}
          className="bg-brand text-white px-6 py-2.5 text-sm hover:bg-brand/80 transition"
        >
          Try Again
        </button>
        <button
          onClick={() => router.push("/shop")}
          className="border border-black/[0.07] text-gray-600 px-5 py-2 text-sm hover:border-brand/30 transition"
        >
          Browse Shop
        </button>
      </div>
    </div>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={
      <div className="max-w-lg mx-auto text-center py-24">
        <div className="w-12 h-12 border-4 border-brand/30 border-t-brand rounded-full animate-spin mx-auto" />
      </div>
    }>
      <PaymentCallback />
    </Suspense>
  );
}
