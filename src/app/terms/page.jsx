import Link from 'next/link'
import Footer from '../_components/Footer'

export const metadata = {
  title: 'Terms & Conditions | ApexGuard',
  description:
    'Terms & Conditions governing the use of ApexGuard website, products, orders, business accounts, and doorstep installation services.',
}

const SECTIONS = [
  {
    title: '1. About ApexGuard',
    paragraphs: [
      'ApexGuard is a smartphone accessories and protection platform offering products such as tempered glass, flip covers, and decorative accessories. We aim to make smartphone protection convenient and accessible.',
    ],
  },
  {
    title: '2. User Accounts',
    bullets: [
      'Users must provide accurate and complete information when creating an account.',
      'You are responsible for maintaining the confidentiality of your login credentials.',
      'You must notify us if you suspect unauthorized access to your account.',
      'ApexGuard reserves the right to restrict accounts involved in fraudulent or abusive activities.',
    ],
  },
  {
    title: '3. Products & Availability',
    bullets: [
      'All products are listed subject to availability.',
      'Customers must select the correct smartphone brand and model before purchasing.',
      'Product images are for representation purposes and may vary slightly from actual products.',
      'Product specifications, descriptions, and prices may be updated without prior notice.',
    ],
  },
  {
    title: '4. Orders & Payments',
    bullets: [
      'Orders are subject to successful confirmation and product availability.',
      'Customers must provide accurate contact and delivery information.',
      'Payments must be completed using the payment methods available at checkout.',
      'ApexGuard reserves the right to reject orders in cases of suspected fraud or incorrect pricing.',
    ],
  },
  {
    title: '5. Shipping & Delivery',
    bullets: [
      'Delivery is available in supported PIN code locations.',
      'Delivery timelines are estimates and may vary depending on location and operational conditions.',
      'Customers are responsible for providing accurate delivery addresses.',
      'Delays caused by external delivery partners or unforeseen circumstances may be beyond our control.',
    ],
  },
  {
    title: '6. Returns & Refunds',
    bullets: [
      'Return and replacement requests are governed by our Return & Refund Policy.',
      'Products must meet the applicable return eligibility conditions.',
      "Refunds, where approved, will be processed according to the applicable payment provider's timelines.",
      'Customers should report damaged, defective, or incorrect products promptly.',
    ],
  },
  {
    title: '7. Business Customers',
    bullets: [
      'Business customers must provide accurate business and contact information.',
      'Bulk orders are subject to applicable pricing, quantity requirements, and stock availability.',
      'Business customers are responsible for reviewing product details and quantities before confirming purchases.',
    ],
  },
  {
    title: '8. Technician Services',
    bullets: [
      'Installation services are subject to location coverage and technician availability.',
      'Technicians are expected to follow applicable service and quality standards.',
      "Service outcomes may depend on the condition and compatibility of the customer's device.",
      'Customers should provide accurate information about their device before requesting installation.',
    ],
  },
  {
    title: '9. User Responsibilities',
    intro: 'Users agree not to:',
    bullets: [
      'Provide false or misleading information.',
      'Misuse the website or its services.',
      'Attempt unauthorized access to ApexGuard systems.',
      'Engage in fraudulent transactions.',
      "Interfere with the website's functionality or security.",
    ],
  },
  {
    title: '10. Intellectual Property',
    paragraphs: [
      'All website content, including the ApexGuard name, logo, graphics, designs, text, and branding, belongs to ApexGuard or its respective rights holders. Unauthorized reproduction or use is prohibited.',
    ],
  },
  {
    title: '11. Limitation of Liability',
    paragraphs: [
      'ApexGuard will take reasonable steps to provide reliable products and services. However, we are not responsible for indirect losses or disruptions beyond our reasonable control, subject to applicable law.',
      'Nothing in these terms excludes liability that cannot legally be excluded.',
    ],
  },
  {
    title: '12. Changes to Terms',
    paragraphs: [
      'ApexGuard reserves the right to update these Terms & Conditions when necessary. Updated terms will be published on this page with a revised date.',
      'Continued use of our website after changes are published constitutes acceptance of the updated terms, to the extent permitted by law.',
    ],
  },
  {
    title: '13. Governing Law',
    paragraphs: [
      'These Terms & Conditions are governed by the laws of India. Any disputes will be handled by the competent courts having jurisdiction, subject to applicable law.',
    ],
  },
]

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      {/* Hero Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Legal
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            Terms &amp; Conditions
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-gray-500 m-0">
            Last Updated: December 13, 2026
          </p>
          <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
            Welcome to <strong>ApexGuard</strong>. By accessing or using our website and services, you agree to the following Terms &amp; Conditions. Please read them carefully before placing an order.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-[920px] w-full mx-auto px-6 py-12 space-y-6">
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 sm:p-10 space-y-8">
          {SECTIONS.map((sec) => (
            <section key={sec.title} className="space-y-2.5">
              <h2 className="text-base sm:text-lg font-extrabold text-gray-900 m-0">
                {sec.title}
              </h2>
              {sec.intro && (
                <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                  {sec.intro}
                </p>
              )}
              {Array.isArray(sec.paragraphs) &&
                sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                    {p}
                  </p>
                ))}
              {Array.isArray(sec.bullets) && (
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-gray-600 m-0">
                  {sec.bullets.map((b, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {/* 14. Contact Us */}
          <section className="space-y-2.5 pt-2 border-t border-gray-100">
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900 m-0">
              14. Contact Us
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
              For questions or assistance regarding these Terms &amp; Conditions, contact us:
            </p>
            <div className="text-xs sm:text-sm text-gray-700 space-y-1 bg-gray-50 border border-gray-200/80 rounded-xl p-4">
              <p className="m-0">
                <strong>Company:</strong> ApexGuard
              </p>
              <p className="m-0">
                <strong>Support Page:</strong>{' '}
                <Link href="/contact" className="text-[#4361EE] font-semibold hover:underline no-underline">
                  Contact Us →
                </Link>
              </p>
            </div>
            <p className="text-xs sm:text-sm text-gray-600 pt-2 m-0">
              By using ApexGuard, you acknowledge that you have read and agreed to these Terms &amp; Conditions.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}
