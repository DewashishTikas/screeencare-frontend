'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Footer from '../_components/Footer'
import { fetchCmsSection } from '../_lib/cmsApi'

const FAQ_SECTIONS = [
  {
    category: 'General & Products',
    items: [
      {
        id: 1,
        question: '1. What is ApexGuard?',
        answer:
          'ApexGuard provides smartphone protection and accessories, including tempered glass, flip covers, and decorative stickers.',
      },
      {
        id: 2,
        question: '2. How do I find products for my phone?',
        answer: 'Select your smartphone brand and model to explore compatible products.',
        cta: { label: 'Select Phone Model →', href: '/book' },
      },
      {
        id: 3,
        question: '3. Which products does ApexGuard offer?',
        answer: 'We offer tempered glass, flip covers, and our Decorate Me Kit.',
        cta: { label: 'Explore Decorate Me Kit →', href: '/decorate-me-kit' },
      },
    ],
  },
  {
    category: 'Orders & Delivery',
    items: [
      {
        id: 4,
        question: '4. How can I place an order?',
        answer:
          'Select your phone model, choose a product, enter your delivery details, and complete checkout.',
        cta: { label: 'Start Booking →', href: '/book' },
      },
      {
        id: 5,
        question: '5. Does ApexGuard offer doorstep delivery?',
        answer: 'Yes, doorstep delivery is available in supported locations.',
      },
      {
        id: 6,
        question: '6. How can I track my order?',
        answer: 'You can check your order status through your ApexGuard account.',
        cta: { label: 'Track Order →', href: '/track' },
      },
    ],
  },
  {
    category: 'Business & Technicians',
    items: [
      {
        id: 7,
        question: '7. Can retailers buy products in bulk?',
        answer:
          'Yes! Retailers can register as business customers and explore bulk purchasing options.',
        cta: { label: 'For Business →', href: '/business' },
      },
      {
        id: 8,
        question: '8. How can I become an ApexGuard technician?',
        answer: 'Apply through our technician registration process on the website.',
        cta: { label: 'Apply as Technician →', href: '/apply-technician' },
      },
      {
        id: 9,
        question: '9. Does ApexGuard provide professional installation?',
        answer:
          'Professional tempered glass installation is available in supported locations, subject to technician availability.',
      },
    ],
  },
  {
    category: 'Support',
    items: [
      {
        id: 10,
        question: '10. How can I contact ApexGuard?',
        answer:
          'Visit our Contact Us page for assistance with orders, products, or partnerships.',
        cta: { label: 'Contact Us →', href: '/contact' },
      },
    ],
  },
]

export default function FaqsPage() {
  const [sections, setSections] = useState(FAQ_SECTIONS)
  const [heading, setHeading] = useState('Frequently Asked Questions')
  const [subheading, setSubheading] = useState(
    'Everything you need to know about ApexGuard products, doorstep delivery, bulk business orders, and technician installation.'
  )
  const [openIds, setOpenIds] = useState(() => new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]))

  useEffect(() => {
    let active = true
    fetchCmsSection('faqs', null).then((data) => {
      if (!active || !data) return
      if (data.heading) setHeading(data.heading)
      if (data.subheading) setSubheading(data.subheading)
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        const mapped = data.categories.map((cat) => ({
          category: cat.title || cat.category || 'General',
          items: (cat.items || []).map((q, idx) => ({
            id: q.id || `${cat.id}-${idx}`,
            question: q.question || '',
            answer: q.answer || '',
            cta: q.cta || null,
          })),
        }))
        setSections(mapped)
        const allIds = mapped.flatMap((s) => s.items.map((i) => i.id))
        setOpenIds(new Set(allIds))
      }
    })
    return () => {
      active = false
    }
  }, [])

  const toggleItem = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      {/* Hero Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Help &amp; FAQs
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            {heading}
          </h1>
          <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto">
            {subheading}
          </p>
        </div>
      </section>

      {/* FAQ Sections */}
      <main className="flex-1 max-w-[920px] w-full mx-auto px-6 py-12 space-y-10">
        {sections.map((section) => (
          <section key={section.category} className="space-y-3.5">
            <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 m-0 px-1">
              {section.category}
            </h2>
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs divide-y divide-gray-100 overflow-hidden">
              {section.items.map((item) => {
                const isOpen = openIds.has(item.id)
                return (
                  <div key={item.id} className="transition-colors">
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      aria-expanded={isOpen}
                      className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 bg-transparent border-none cursor-pointer hover:bg-gray-50/70 transition-colors"
                    >
                      <span className="text-sm sm:text-base font-bold text-gray-900">
                        {item.question}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-transform ${
                          isOpen
                            ? 'bg-blue-50 text-[#4361EE] rotate-180'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        ▾
                      </span>
                    </button>

                    {isOpen && (
                      <div className="px-5 sm:px-6 pb-5 pt-0.5 space-y-2.5">
                        <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                          {item.answer}
                        </p>
                        {item.cta && (
                          <Link
                            href={item.cta.href}
                            className="inline-block text-xs font-bold text-[#4361EE] hover:underline no-underline"
                          >
                            {item.cta.label}
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        ))}

        {/* Bottom Contact Callout */}
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-gray-900 m-0">
              Still have questions?
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 m-0">
              Our support team is happy to help with orders, products, or partnerships.
            </p>
          </div>
          <Link
            href="/contact"
            className="px-5 py-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs sm:text-sm font-bold no-underline text-center shrink-0"
          >
            Contact Us →
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  )
}
