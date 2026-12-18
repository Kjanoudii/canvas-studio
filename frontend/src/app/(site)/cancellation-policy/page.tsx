export const metadata = { title: "Cancellation & Refund Policy — Canvas Studio" };

export default function CancellationPolicyPage() {
  return (
    <div className="max-w-2xl mx-auto py-6">
      <h1 className="text-2xl font-normal text-gray-900 mb-1">Workshop Booking & Cancellation Policy</h1>
      <p className="text-sm text-gray-400 mb-8">Canvas Studio</p>

      <div className="space-y-6 text-sm text-gray-600 leading-relaxed">
        <p>At Canvas Studio, we aim to provide an enjoyable and seamless creative experience for everyone. Please review the following policies before confirming your booking.</p>

        {[
          {
            title: "1. Booking & Payment",
            items: [
              "Full payment is required to secure your spot.",
              "Bookings are only confirmed once payment has been successfully completed.",
              "All bookings are subject to availability.",
              "By completing your booking, you agree to our terms and conditions.",
            ],
          },
          {
            title: "2. Cancellations & Refunds",
            items: [
              "All workshop bookings are non-refundable, except where required by applicable law.",
              "Cancellations, personal circumstances or failure to attend do not qualify for a refund.",
              "Promotional and discounted bookings are also non-refundable.",
            ],
          },
          {
            title: "3. Rescheduling",
            items: [
              "Rescheduling requests must be submitted at least 48 hours before the scheduled workshop.",
              "Each booking may be rescheduled once only, subject to availability.",
              "If the selected workshop is of a higher value, the price difference must be paid.",
              "Requests made less than 48 hours before the workshop will not be accepted.",
            ],
          },
          {
            title: "4. Late Arrivals & No-Shows",
            items: [
              "Participants are requested to arrive 10 minutes before the scheduled workshop.",
              "A maximum grace period of 15 minutes is permitted.",
              "Late arrivals may be refused entry to avoid disrupting the experience of other participants.",
              "No-shows and missed workshops are not eligible for refunds or rescheduling.",
            ],
          },
        ].map(section => (
          <section key={section.title}>
            <h2 className="text-base font-normal text-gray-800 mb-2">{section.title}</h2>
            <ul className="list-disc pl-5 space-y-1">
              {section.items.map(item => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ))}

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">5. Workshop Cancellation by Canvas Studio</h2>
          <p>Canvas Studio reserves the right to cancel, postpone or reschedule a workshop due to unforeseen circumstances, instructor availability or insufficient registrations.</p>
          <p className="mt-2">In such cases, participants will be notified and offered the option to reschedule, transfer their booking to another workshop of equivalent value, or receive a full refund.</p>
        </section>

        {[
          {
            title: "6. Age Requirements & Participation",
            items: [
              "Participants must meet the age requirements specified in each workshop description.",
              "Children must be supervised by a parent or guardian where required.",
              "Participants are responsible for informing the studio of any allergies, sensitivities or special requirements before attending.",
            ],
          },
          {
            title: "7. Materials & Artwork Collection",
            items: [
              "All necessary tools and materials are included unless otherwise specified.",
              "Artwork requiring drying, firing or additional preparation must be collected within 14 days of receiving the collection notification.",
              "Uncollected artwork may be disposed of after 30 days.",
              "Canvas Studio cannot guarantee the condition of artwork left beyond the designated collection period.",
            ],
          },
        ].map(section => (
          <section key={section.title}>
            <h2 className="text-base font-normal text-gray-800 mb-2">{section.title}</h2>
            <ul className="list-disc pl-5 space-y-1">
              {section.items.map(item => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ))}

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">8. Photography & Videography</h2>
          <p>Photography and videography may take place during workshops for documentation and promotional purposes. Participants who prefer not to be photographed or filmed are kindly requested to inform our team. Consent from a parent or guardian will be obtained before identifiable images of minors are used for promotional purposes.</p>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">9. Studio Etiquette</h2>
          <p>We kindly ask all participants to respect our studio, instructors, materials and fellow participants. Canvas Studio reserves the right to refuse participation in cases of inappropriate, disruptive or unsafe behavior.</p>
        </section>

        <section>
          <h2 className="text-base font-normal text-gray-800 mb-2">10. Booking Assistance</h2>
          <p>For any questions regarding your booking or rescheduling requests, please <a href="/contact" className="text-accent hover:underline">contact us</a> through our official communication channels.</p>
        </section>

        <div className="bg-canvas-100 p-5 mt-8">
          <p className="font-normal text-gray-800 mb-1">By completing your booking, you acknowledge and agree to the above policies.</p>
          <p className="text-gray-500 text-sm">Canvas Studio — Let&apos;s create something together.</p>
        </div>
      </div>
    </div>
  );
}
