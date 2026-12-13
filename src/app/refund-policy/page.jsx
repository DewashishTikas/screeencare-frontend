import Link from 'next/link'
import Footer from '../_components/Footer'

export const metadata = {
  title: 'Return & Refund Policy | ApexGuard',
  description:
    'Return, replacement, and refund policy for ApexGuard smartphone accessories and installation services.',
}

const SECTIONS = [
  {
    title: '1. Return Eligibility',
    intro: 'Customers may request a return or replacement if:',
    bullets: [
      'The product received is damaged.',
      'The wrong product or smartphone model has been delivered.',
      'The product has a manufacturing defect.',
      'The product received does not match the confirmed order.',
    ],
    outro: 'All requests are subject to verification and applicable consumer rights.',
  },
  {
    title: '2. Non-Returnable Situations',
    intro: 'Returns may not be accepted in situations involving:',
    bullets: [
      'Damage caused by improper handling or misuse.',
      'Normal wear and tear after delivery.',
      'Incorrect product selection by the customer, where the correct product was supplied.',
      'Products damaged after installation or use, unless covered by applicable warranty or consumer protection rights.',
    ],
    outro: 'These exclusions do not affect any rights that cannot legally be restricted.',
  },
  {
    title: '3. Reporting an Issue',
    bullets: [
      'Customers should contact our support team as soon as possible after receiving the product.',
      'Provide your order ID, a description of the issue, and supporting photographs or videos where applicable.',
      'Our team may request additional information to verify the complaint.',
    ],
  },
  {
    title: '4. Replacement Process',
    intro: 'Once a return or replacement request is approved:',
    bullets: [
      'The product may need to be returned for inspection.',
      'A replacement will be arranged subject to stock availability.',
      'If a replacement is unavailable, an eligible refund may be offered.',
    ],
  },
  {
    title: '5. Refund Policy',
    bullets: [
      'Refunds are issued only for eligible and approved cases.',
      'Approved refunds will generally be processed through the original payment method.',
      'Processing time depends on the payment provider or bank.',
      'Customers will be informed when a refund is initiated.',
    ],
  },
  {
    title: '6. Business & Bulk Orders',
    paragraphs: [
      'Return and replacement requests for business or bulk orders are reviewed based on the order details, product condition, and applicable agreement.',
    ],
  },
]

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      {/* Hero Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Policies
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            Return &amp; Refund Policy
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-gray-500 m-0">
            Last Updated: December 13, 2026
          </p>
          <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
            At <strong>ApexGuard</strong>, customer satisfaction is important to us. We aim to provide quality smartphone accessories and reliable services. This policy explains the conditions for returns, replacements, and refunds.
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
              {sec.intro && (
                <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                  {sec.intro}
                </p>
              )}
              {Array.isArray(sec.bullets) && (
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-gray-600 m-0">
                  {sec.bullets.map((b, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {b}
                    </li>
                  ))}
                </ul>
              )}
              {sec.outro && (
                <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                  {sec.outro}
                </p>
              )}
            </section>
          ))}

          {/* 7. Contact Us */}
          <section className="space-y-2.5 pt-2 border-t border-gray-100">
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900 m-0">
              7. Contact Us
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
              For return, replacement, or refund assistance, contact:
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
              We are committed to resolving genuine product and service-related concerns fairly and transparently.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}
