export const metadata = { title: "Shipping & Returns — Canvas Studio" };

export default function ShippingReturnsPage() {
  return (
    <div className="max-w-2xl mx-auto py-6">
      <h1 className="text-2xl font-normal text-gray-900 mb-1">Shipping & Returns</h1>
      <p className="text-sm text-gray-400 mb-8">Canvas Studio</p>

      <div className="space-y-6 text-sm text-gray-600 leading-relaxed">
        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">Delivery Options</h2>
          <p>When placing a shop order, you can choose from two options:</p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li><strong>Pickup</strong> — collect your order from the studio at a time we agree. No delivery charge.</li>
            <li><strong>Delivery</strong> — we deliver within Kuwait. Delivery charges and timelines will be confirmed at the time of your order.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">Order Processing</h2>
          <p>Orders are processed within 1–3 business days. You will receive a confirmation once your order is ready for pickup or dispatched for delivery. For custom or handmade items, processing times may be longer — we will notify you if this applies to your order.</p>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">Returns & Exchanges</h2>
          <p>We want you to be happy with your purchase. If there is a problem with your order, please contact us within 7 days of receiving it.</p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>Damaged or incorrect items will be replaced or refunded.</li>
            <li>Items must be unused and in their original condition to be eligible for a return.</li>
            <li>Handmade, custom and sale items are non-returnable unless faulty.</li>
            <li>Digital gift cards are non-refundable.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">Artwork from Workshops</h2>
          <p>For artwork created in workshops that requires additional preparation (drying, firing, etc.), please refer to our <a href="/cancellation-policy#artwork" className="text-accent hover:underline">Workshop Policy</a> for collection timelines.</p>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">Contact Us</h2>
          <p>For any shipping or returns queries, email us at <a href="mailto:you@canvasstudio.kw" className="text-accent hover:underline">you@canvasstudio.kw</a> or use our <a href="/contact" className="text-accent hover:underline">contact form</a>.</p>
        </section>
      </div>
    </div>
  );
}
