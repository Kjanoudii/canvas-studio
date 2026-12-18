"use client";

import FaqItem from "@/components/FaqItem";

const sections = [
  {
    id: "workshops",
    title: "Workshops",
    faqs: [
      {
        q: "How do I book a workshop?",
        a: "Browse our workshops page, choose a session that suits you, and click 'Book Now'. You'll need a Canvas Studio account to complete your booking. Payment is taken at the time of booking to secure your spot.",
      },
      {
        q: "What is your cancellation policy?",
        a: "You can cancel up to 48 hours before the workshop start time for a full refund. Cancellations within 48 hours are non-refundable, but you're welcome to transfer your spot to a friend or swap to another available session at no charge.",
      },
      {
        q: "What should I bring to a workshop?",
        a: "Just yourself and your enthusiasm. All materials, tools, and aprons are included in the workshop fee. We recommend wearing clothes you don't mind getting paint or clay on, just in case.",
      },
    ],
  },
  {
    id: "shop",
    title: "Shop",
    faqs: [
      {
        q: "How long does delivery take?",
        a: "Standard delivery within Kuwait takes 2–4 business days. Express next-day delivery is available at checkout for an additional fee. You'll receive a confirmation email with tracking details once your order has been dispatched.",
      },
      {
        q: "Can I return or exchange an item?",
        a: "We accept returns on unused, unopened items within 14 days of delivery. To start a return, contact us through the shop page with your order number. Personalised or custom items cannot be returned unless faulty.",
      },
      {
        q: "What materials do you stock?",
        a: "Our shop carries a curated selection of professional-grade art supplies including acrylic and oil paints, watercolour sets, canvases, brushes, drawing tools, clay, and specialty papers. Stock is updated regularly, so check back often.",
      },
    ],
  },
  {
    id: "studio",
    title: "Studio",
    faqs: [
      {
        q: "Where is Canvas Studio located?",
        a: "We're based in Kuwait City. Our full address and a map link are on the Contact page. The studio is open Sunday to Thursday, 10 am–8 pm, and Saturday 11 am–6 pm.",
      },
      {
        q: "Is the studio accessible for people with disabilities?",
        a: "Yes. The studio is on the ground floor with step-free entrance, wide doorways, and accessible bathrooms. If you have any specific requirements, please get in touch before your visit and we'll make sure everything is set up for you.",
      },
      {
        q: "Is there parking nearby?",
        a: "There is free on-site parking directly outside the studio with dedicated accessible bays. Street parking is also available on the surrounding roads.",
      },
    ],
  },
  {
    id: "account",
    title: "Account",
    faqs: [
      {
        q: "How do I create an account?",
        a: "Click 'Sign Up' in the top navigation, fill in your name, email address, and choose a password. Once you've verified your email, your account is ready to use for booking workshops, tracking orders, and managing your profile.",
      },
      {
        q: "How do I manage or view my bookings?",
        a: "Log in and head to My Account, then select 'My Bookings'. From there you can see upcoming and past sessions, download booking confirmations, and cancel or transfer a spot where the policy allows.",
      },
      {
        q: "I've forgotten my password. What should I do?",
        a: "On the login page, click 'Forgot password?' and enter your email address. We'll send you a secure reset link within a few minutes. Check your spam folder if it doesn't arrive. The link expires after 24 hours.",
      },
    ],
  },
  {
    id: "gift-cards",
    title: "Gift Cards",
    faqs: [
      {
        q: "How do I purchase a gift card?",
        a: "Gift cards are available in the shop in denominations of 10, 25, 50, and 100 KWD. You can buy them online and receive a digital code by email, or pick up a physical card in-studio.",
      },
      {
        q: "How do I redeem a gift card?",
        a: "At checkout, enter your gift card code in the 'Gift Card' field and the value will be applied to your order instantly. Gift cards can be used towards workshops, shop purchases, or private events.",
      },
      {
        q: "Do gift cards expire?",
        a: "Canvas Studio gift cards are valid for 12 months from the date of purchase. The expiry date is printed on physical cards and included in the digital confirmation email. Expired cards cannot be extended or refunded.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      {/* Header */}
      <div className="max-w-2xl mb-16">
        <h1 className="font-display text-5xl mb-5">Frequently Asked Questions</h1>
        <p className="text-lg text-[var(--color-text-muted)] leading-relaxed">
          Everything you need to know about workshops, the shop, and life at Canvas Studio.
          Can't find what you're looking for?{" "}
          <a href="/contact" className="underline underline-offset-4 hover:text-[var(--color-accent)] transition-colors">
            Get in touch
          </a>
          .
        </p>
      </div>

      {/* Sections */}
      <div className="space-y-16">
        {sections.map((section) => (
          <section key={section.id} id={section.id}>
            <h2 className="font-display text-3xl mb-6 pb-4 border-b border-[var(--color-border)]">
              {section.title}
            </h2>
            <div>
              {section.faqs.map((faq) => (
                <FaqItem key={faq.q} q={faq.q} a={faq.a} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
