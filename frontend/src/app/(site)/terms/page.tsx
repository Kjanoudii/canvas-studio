export const metadata = { title: "Terms & Conditions — Canvas Studio" };

const sections = [
  {
    id: "use-of-services",
    heading: "Use of Services",
    body: [
      "By accessing or using Canvas Studio's website, booking system, or purchasing from our shop, you agree to these Terms & Conditions. These terms govern your use of all services provided by Canvas Studio.",
      "You must be at least 16 years of age to register an account or book a workshop independently. Participants under 16 must be accompanied by a responsible adult unless otherwise stated on the workshop listing.",
      "Canvas Studio reserves the right to refuse service to anyone at any time, including where behaviour is disruptive or contrary to our community guidelines.",
    ],
  },
  {
    id: "bookings",
    heading: "Bookings",
    body: [
      "Workshop bookings are confirmed only upon receipt of full payment. A confirmation email will be sent to the address provided at checkout.",
      "Spaces are limited and allocated on a first-come, first-served basis. Canvas Studio cannot guarantee availability until payment has been processed.",
      "Bookings are made for a specific date and session. Transferring a booking to a different session is subject to availability and must be requested at least 48 hours before the original session time.",
    ],
  },
  {
    id: "cancellation-policy",
    heading: "Cancellation Policy",
    body: [
      "Cancellations made more than 7 days before the session date are eligible for a full refund or credit note, at your choice.",
      "Cancellations made between 3 and 7 days before the session date are eligible for a credit note only — no cash or card refund will be issued.",
      "Cancellations made less than 72 hours before the session date are non-refundable and no credit note will be issued.",
      "If Canvas Studio cancels or reschedules a session, you will be offered a full refund or the option to transfer to an alternative date.",
    ],
  },
  {
    id: "shop-and-orders",
    heading: "Shop & Orders",
    body: [
      "All prices displayed in our online shop are in KWD and inclusive of applicable taxes unless otherwise stated.",
      "Orders are processed within 1–2 business days. Delivery timelines are estimates and Canvas Studio is not liable for delays caused by third-party couriers.",
      "If an item is out of stock after your order has been placed, we will notify you promptly and offer a full refund or suitable alternative.",
      "Returns are accepted within 14 days of delivery for unused, unopened items in their original packaging. Return shipping costs are the responsibility of the customer unless the item was faulty or incorrectly sent.",
    ],
  },
  {
    id: "intellectual-property",
    heading: "Intellectual Property",
    body: [
      "All content on the Canvas Studio website — including images, text, logos, course materials, and design — is the property of Canvas Studio and may not be reproduced, distributed, or used without prior written permission.",
      "Artwork created by participants during workshops remains the intellectual property of the participant. Canvas Studio may photograph sessions for promotional purposes; participants who object to being photographed should notify their instructor before the session begins.",
    ],
  },
  {
    id: "limitation-of-liability",
    heading: "Limitation of Liability",
    body: [
      "Canvas Studio takes reasonable care to ensure that all workshops and products are safe and fit for purpose. However, to the fullest extent permitted by law, Canvas Studio is not liable for any indirect, incidental, or consequential loss arising from participation in our services.",
      "Participants engage in workshops at their own risk. Canvas Studio is not responsible for damage to personal property or any injury sustained as a result of failure to follow instructor guidance.",
      "These terms do not affect any statutory rights you have as a consumer that cannot be excluded or limited by law.",
    ],
  },
  {
    id: "contact",
    heading: "Contact",
    body: [
      "If you have any questions about these Terms & Conditions, or wish to raise a concern, please get in touch with us.",
      "Canvas Studio — hello@canvasstudio.kw",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      <div className="max-w-2xl mb-16">
        <h1 className="font-display text-5xl mb-4">Terms &amp; Conditions</h1>
        <p className="text-sm text-[var(--color-text-muted)]">Last updated: December 2024</p>
      </div>

      <div className="max-w-2xl space-y-14">
        {sections.map((section) => (
          <section key={section.id} id={section.id}>
            <h2 className="font-display text-2xl mb-5">{section.heading}</h2>
            <div className="space-y-4">
              {section.body.map((paragraph, i) => (
                <p key={i} className="text-[var(--color-text-muted)] leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
