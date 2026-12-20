'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Footer from '../_components/Footer'
import { fetchCmsSection } from '../_lib/cmsApi'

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

const DEFAULT_PARTNERS = [
  { id: '1', name: 'Metro Mobile Hub', city: 'Mumbai', category: 'Retail Partner', logoText: 'MM', description: '' },
  { id: '2', name: 'SmartGear Electronics', city: 'Delhi NCR', category: 'B2B Distributor', logoText: 'SG', description: '' },
  { id: '3', name: 'SwiftLink Fleet Ops', city: 'Bengaluru', category: 'Corporate Client', logoText: 'SL', description: '' },
  { id: '4', name: 'PixelCare Stores', city: 'Pune', category: 'Retail Partner', logoText: 'PC', description: '' },
  { id: '5', name: 'TechZone Accessories', city: 'Hyderabad', category: 'Authorized Reseller', logoText: 'TZ', description: '' },
  { id: '6', name: 'UrbanShield Solutions', city: 'Ahmedabad', category: 'Strategic Alliance', logoText: 'US', description: '' },
]

export default function PartnersClient() {
  const [heading, setHeading] = useState('Trusted by Retailers, Enterprises & Strategic Partners')
  const [subheading, setSubheading] = useState(
    'From neighborhood mobile stores to enterprise device fleets, ApexGuard collaborates with partners who value precision protection.'
  )
  const [partners, setPartners] = useState(DEFAULT_PARTNERS)

  useEffect(() => {
    let active = true
    fetchCmsSection('partners', null).then((data) => {
      if (!active || !data) return
      if (data.heading) setHeading(data.heading)
      if (data.subheading) setSubheading(data.subheading)
      if (Array.isArray(data.partners) && data.partners.length > 0) {
        setPartners(data.partners)
      }
    })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Clients &amp; Partners
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            {heading}
          </h1>
          <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto">
            {subheading}
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[1140px] w-full mx-auto px-6 py-12 space-y-12">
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

        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-gray-900 m-0">
            Featured Clients &amp; Collaborations
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {partners.map((partner, idx) => (
              <div
                key={partner.id || partner.name || idx}
                className="bg-white rounded-2xl border border-gray-200/90 p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {partner.logoUrl ? (
                      <img
                        src={partner.logoUrl}
                        alt={partner.name}
                        className="h-10 w-10 rounded-xl object-contain border border-gray-100 bg-gray-50"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-xl bg-blue-50 text-[#4361EE] font-extrabold text-xs flex items-center justify-center shrink-0">
                        {partner.logoText || String(partner.name || 'AP').slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h3 className="text-sm font-extrabold text-gray-900 m-0">{partner.name}</h3>
                      <p className="text-xs text-gray-500 mt-0.5 mb-0">{partner.city}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 shrink-0">
                    {partner.category}
                  </span>
                </div>
                {partner.description ? (
                  <p className="text-xs text-gray-600 m-0 leading-relaxed">{partner.description}</p>
                ) : null}
              </div>
            ))}
          </div>
        </section>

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
