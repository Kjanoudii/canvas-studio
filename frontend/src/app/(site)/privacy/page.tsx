export const metadata = { title: "Privacy Policy — Canvas Studio" };

export default function PrivacyPage() {
  return (
    <div className="max-w-2xl mx-auto py-6">
      <h1 className="text-2xl font-normal text-gray-900 mb-1">Privacy Policy</h1>
      <p className="text-sm text-gray-400 mb-8">Last updated: 2025</p>

      <div className="space-y-6 text-sm text-gray-600 leading-relaxed">
        <p>Canvas Studio ("we", "us", "our") is committed to protecting your personal information. This policy explains what data we collect, how we use it, and your rights.</p>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">1. What We Collect</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Name, email address and phone number when you register, book or make an inquiry</li>
            <li>Payment information — processed securely by our payment provider, not stored by us</li>
            <li>Booking and order history</li>
            <li>Email address if you subscribe to our newsletter</li>
            <li>Any information you voluntarily provide in forms or messages</li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">2. How We Use Your Data</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>To process and confirm your bookings and orders</li>
            <li>To send booking confirmations, reminders and receipts</li>
            <li>To respond to your inquiries</li>
            <li>To send newsletters and studio updates (only if you have subscribed)</li>
            <li>To improve our services and website</li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">3. Data Sharing</h2>
          <p>We do not sell, rent or trade your personal data. We may share it with third-party service providers (payment processors, email services) solely to operate our services, under strict confidentiality agreements.</p>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">4. Photography & Videography</h2>
          <p>We may photograph or film workshop sessions for documentation and promotional use. If you would prefer not to be included, please inform our team. We will not use identifiable images of minors without parental/guardian consent.</p>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">5. Your Rights</h2>
          <p>You have the right to access, correct or delete your personal data. To make a request, contact us at <a href="mailto:you@canvasstudio.kw" className="text-accent hover:underline">you@canvasstudio.kw</a>.</p>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">6. Data Retention</h2>
          <p>We retain your data for as long as necessary to provide our services and comply with legal obligations. You may request deletion at any time.</p>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">7. Cookies</h2>
          <p>Our website uses essential cookies to maintain your session and shopping cart. We do not use tracking or advertising cookies.</p>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">8. Contact</h2>
          <p>For privacy-related inquiries: <a href="mailto:you@canvasstudio.kw" className="text-accent hover:underline">you@canvasstudio.kw</a></p>
        </section>

        <p className="text-xs text-gray-400 mt-8">Canvas Studio</p>
      </div>
    </div>
  );
}
