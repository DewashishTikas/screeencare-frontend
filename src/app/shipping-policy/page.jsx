import Link from 'next/link'
import Footer from '../_components/Footer'

export const metadata = {
  title: 'Shipping & Delivery Policy | ApexGuard',
  description:
    'Shipping and delivery policy explaining order processing, PIN code coverage, timelines, tracking, and doorstep installation.',
}

const SECTIONS = [
  {
    title: '1. Delivery Availability',
    bullets: [
      'Delivery is available in supported PIN code locations.',
      'Service availability depends on your delivery address.',
      'Customers can check delivery availability during checkout.',
    ],
  },
  {
    title: '2. Order Processing',
    bullets: [
      'Orders are processed after successful order confirmation and payment, where applicable.',
      'Processing time may vary depending on product availability and order volume.',
      'Customers will receive order updates through available communication channels.',
    ],
  },
  {
    title: '3. Delivery Time',
    bullets: [
      "Delivery timelines depend on the customer's location and selected delivery service.",
      'Estimated delivery times are communicated during checkout or order confirmation.',
      'Unexpected circumstances, weather conditions, or logistics issues may cause delays.',
    ],
  },
  {
    title: '4. Shipping Charges',
    bullets: [
      'Applicable delivery or shipping charges will be displayed during checkout before order confirmation.',
      'Charges may vary depending on location, order size, and delivery method.',
    ],
  },
  {
    title: '5. Order Tracking',
    paragraphs: [
      'Customers can check their order status through their ApexGuard account, where tracking information is available.',
    ],
  },
  {
    title: '6. Delivery Responsibilities',
    bullets: [
      'Customers must provide accurate delivery addresses and contact details.',
      'Customers should ensure someone is available to receive the order.',
      'If delivery cannot be completed due to incorrect details or customer unavailability, additional delivery arrangements may be required.',
    ],
  },
  {
    title: '7. Business Orders',
    paragraphs: [
      'Bulk and business orders may have different processing and delivery timelines depending on order quantity, stock availability, and delivery location.',
    ],
  },
  {
    title: '8. Installation Services',
    paragraphs: [
      'For orders involving professional installation, service availability depends on the PIN code, technician availability, and operational coverage.',
    ],
  },
]

export default function ShippingPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      {/* Hero Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Policies
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            Shipping &amp; Delivery Policy
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-gray-500 m-0">
            Last Updated: December 13, 2026
          </p>
          <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
            At <strong>ApexGuard</strong>, we aim to deliver your smartphone accessories safely and conveniently. This policy explains how orders are processed, shipped, and delivered.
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

          {/* 9. Contact Us */}
          <section className="space-y-2.5 pt-2 border-t border-gray-100">
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900 m-0">
              9. Contact Us
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
              For shipping or delivery-related questions, contact:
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
              ApexGuard aims to provide a reliable and convenient delivery experience for every customer.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}
