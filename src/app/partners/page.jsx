import Link from 'next/link'
import Footer from '../_components/Footer'

export const metadata = {
  title: 'Our Clients & Partners | ApexGuard',
  description:
    'Discover the mobile retailers, corporate teams, logistics alliances, and accessory partners working with ApexGuard.',
}

const PARTNER_GROUPS = [
  {
    badge: 'Retail Network',
    title: 'Authorized Mobile Retail Stores',
    description:
      'Independent smartphone showrooms and multi-brand mobile stores sourcing genuine tempered glass and flip covers in bulk.',
    highlights: ['GST-compliant bulk invoicing', 'Model-matched SKU fulfillment', 'Priority restock alerts'],
  },
  {
    badge: 'Corporate Clients',
    title: 'Enterprise & Fleet Device Care',
    description:
      'Companies equipping field sales, delivery, and executive teams with uniform screen protection and protective cases.',
    highlights: ['Bulk order pricing', 'Scheduled on-site installation', 'Dedicated account support'],
  },
  {
    badge: 'Strategic Alliances',
    title: 'Accessory Manufacturers & Logistics Partners',
    description:
      'Direct partnerships with glass fabricators, 3M skin suppliers, and hyperlocal delivery specialists to keep quality high.',
    highlights: ['9H optical-grade glass sourcing', 'Same-day local dispatch', 'Verified quality checks'],
  },
]

const COLLABORATION_CARDS = [
  { name: 'Metro Mobile Hub', city: 'Mumbai', category: 'Retail Partner' },
  { name: 'SmartGear Electronics', city: 'Delhi NCR', category: 'B2B Distributor' },
  { name: 'SwiftLink Fleet Ops', city: 'Bengaluru', category: 'Corporate Client' },
  { name: 'PixelCare Stores', city: 'Pune', category: 'Retail Partner' },
  { name: 'TechZone Accessories', city: 'Hyderabad', category: 'Authorized Reseller' },
  { name: 'UrbanShield Solutions', city: 'Ahmedabad', category: 'Strategic Alliance' },
]

export default function PartnersPage() {
  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      {/* Hero Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Clients &amp; Partners
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            Trusted by Retailers, Enterprises &amp; Strategic Partners
          </h1>
          <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto">
            From neighborhood mobile stores to enterprise device fleets, ApexGuard collaborates with partners who value precision protection.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[1140px] w-full mx-auto px-6 py-12 space-y-12">
        {/* Partner Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PARTNER_GROUPS.map((group) => (
            <div
              key={group.title}
              className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 space-y-3"
            >
              <span className="inline-block text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#4361EE]">
                {group.badge}
              </span>
              <h2 className="text-lg font-extrabold text-gray-900 m-0">{group.title}</h2>
              <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                {group.description}
              </p>
              <ul className="list-disc pl-4 space-y-1 text-xs text-gray-600 m-0 pt-1">
                {group.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Featured Clients & Collaborations */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-gray-900 m-0">
            Featured Clients &amp; Collaborations
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {COLLABORATION_CARDS.map((partner) => (
              <div
                key={partner.name}
                className="bg-white rounded-2xl border border-gray-200/90 p-5 flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="text-sm font-extrabold text-gray-900 m-0">{partner.name}</h3>
                  <p className="text-xs text-gray-500 mt-0.5 mb-0">{partner.city}</p>
                </div>
                <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 shrink-0">
                  {partner.category}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Partnership CTA */}
        <section className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-gray-900 m-0">
              Want to Partner with ApexGuard?
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 m-0">
              Register for B2B bulk purchasing or reach out to discuss strategic collaborations.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/business"
              className="px-5 py-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs sm:text-sm font-bold no-underline"
            >
              Business Portal →
            </Link>
            <Link
              href="/contact"
              className="px-5 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs sm:text-sm font-bold no-underline"
            >
              Contact Team
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
