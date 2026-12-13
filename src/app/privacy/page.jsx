import Link from 'next/link'
import Footer from '../_components/Footer'

export const metadata = {
  title: 'Privacy Policy | ApexGuard',
  description:
    'Privacy Policy explaining how ApexGuard collects, uses, stores, and protects your personal information.',
}

const SECTIONS = [
  {
    title: '1. Information We Collect',
    intro: 'We may collect the following information:',
    bullets: [
      { label: 'Personal Information:', text: 'Name, email address, and phone number.' },
      { label: 'Delivery Information:', text: 'Shipping address, PIN code, and location details.' },
      { label: 'Account Information:', text: 'Login credentials and account details.' },
      {
        label: 'Order Information:',
        text: 'Products purchased, smartphone model, order history, and transaction details.',
      },
      {
        label: 'Business Information:',
        text: 'Business name and contact details when registering as a business customer.',
      },
    ],
  },
  {
    title: '2. How We Use Your Information',
    intro: 'We use your information to:',
    bullets: [
      { text: 'Process and deliver your orders.' },
      { text: 'Provide customer support and updates.' },
      { text: 'Manage customer and business accounts.' },
      { text: 'Coordinate delivery and technician services.' },
      { text: 'Improve our website, products, and customer experience.' },
      { text: 'Communicate important service-related information.' },
    ],
  },
  {
    title: '3. Information Sharing',
    paragraphs: ['ApexGuard does not sell your personal information.'],
    intro: 'We may share relevant information with trusted third-party service providers, including:',
    bullets: [
      { text: 'Delivery partners for order fulfilment.' },
      { text: 'Payment providers for secure transactions.' },
      { text: 'Technology and hosting providers for website operations.' },
      { text: 'Technicians when required to fulfil an installation service.' },
    ],
    outro: 'These parties should use the information only for their intended services.',
  },
  {
    title: '4. Data Security',
    paragraphs: [
      'We take reasonable technical and organizational measures to protect your personal information against unauthorized access, misuse, loss, or disclosure.',
      'However, no online platform can guarantee absolute data security.',
    ],
  },
  {
    title: '5. Cookies',
    paragraphs: [
      'Our website may use cookies and similar technologies to improve functionality, understand website usage, and enhance your browsing experience.',
      'You can manage cookies through your browser settings.',
    ],
  },
  {
    title: '6. Data Retention',
    paragraphs: [
      'We retain personal information only for as long as necessary to provide our services, fulfil business requirements, resolve disputes, and comply with applicable legal obligations.',
    ],
  },
  {
    title: '7. Your Privacy Rights',
    intro: 'You may have the right to:',
    bullets: [
      { text: 'Access your personal information.' },
      { text: 'Request correction of inaccurate information.' },
      { text: 'Request deletion of personal information, subject to applicable legal requirements.' },
      { text: 'Withdraw consent where processing is based on consent.' },
      { text: 'Raise privacy-related concerns with us.' },
    ],
    outro: 'To exercise these rights, contact our support team.',
  },
  {
    title: '8. Third-Party Links',
    paragraphs: [
      'Our website may contain links to third-party websites. ApexGuard is not responsible for the privacy practices or content of external websites.',
    ],
  },
  {
    title: "9. Children's Privacy",
    paragraphs: [
      "Our services are not intended for children under 18 without appropriate parental or guardian involvement. We do not knowingly collect children's personal information without appropriate authorization.",
    ],
  },
  {
    title: '10. Changes to This Policy',
    paragraphs: [
      'We may update this Privacy Policy from time to time. Any changes will be published on this page along with the revised update date.',
    ],
  },
]

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      {/* Hero Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Legal &amp; Privacy
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-gray-500 m-0">
            Last Updated: December 13, 2026
          </p>
          <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
            At <strong>ApexGuard</strong>, your privacy matters to us. This Privacy Policy explains how we collect, use, store, and protect your personal information when you visit our website or use our services.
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
                      {b.label && <strong>{b.label} </strong>}
                      {b.text}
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

          {/* 11. Contact Us */}
          <section className="space-y-2.5 pt-2 border-t border-gray-100">
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900 m-0">
              11. Contact Us
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
              If you have questions or concerns regarding this Privacy Policy, please contact us:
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
              We are committed to respecting your privacy and protecting your information.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}
