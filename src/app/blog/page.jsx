'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Footer from '../_components/Footer'
import { fetchCmsSection } from '../_lib/cmsApi'

const CATEGORIES = ['All', 'Guides', 'Industry Updates', 'Company News']

const ARTICLES = [
  {
    id: 'tempered-glass-guide',
    category: 'Guides',
    date: 'December 12, 2026',
    readTime: '4 min read',
    title: 'How to Choose the Right Tempered Glass for Curved vs Flat Displays',
    excerpt:
      'From 9H hardness and oleophobic coatings to edge-to-edge UV adhesion, learn which protector fits your smartphone best.',
    content: [
      'Modern flagship smartphones ship with either flat OLED panels or subtle 2.5D/curved edges. Picking the wrong screen protector often leads to halo effects, lifted corners, or reduced touch sensitivity.',
      'For flat displays, full-coverage 2.5D tempered glass with Japanese Asahi glass substrate gives maximum drop protection without interfering with cases. For curved edges, precision-aligned UV-cured or full-glue glass ensures zero air pockets and seamless ultrasonic fingerprint recognition.',
      'When you book with ApexGuard, our catalog automatically matches your exact phone brand and model so you never have to guess compatibility.',
    ],
  },
  {
    id: 'doorstep-installation-expansion',
    category: 'Company News',
    date: 'December 8, 2026',
    readTime: '3 min read',
    title: 'ApexGuard Expands Certified Doorstep Installation Across Major PIN Codes',
    excerpt:
      'We are onboarding trained technicians and expanding our 1-hour doorstep installation network to serve more neighborhoods.',
    content: [
      'Applying a screen protector at home often ends with trapped dust particles or misaligned cutouts. ApexGuard was built to eliminate that frustration by bringing trained technicians directly to your home or office.',
      'Every ApexGuard technician carries dust-free alignment tools, microfiber prep kits, and verified tempered glass stock matched to your order.',
      'Retailers and aspiring technicians can also join our network through our Business Bulk Order and Become a Technician portals.',
    ],
  },
  {
    id: 'flip-cover-protection',
    category: 'Industry Updates',
    date: 'December 2, 2026',
    readTime: '5 min read',
    title: 'Why Combining Tempered Glass & Flip Covers Cuts Screen Repair Costs by 70%',
    excerpt:
      'Corner impacts account for most cracked displays. Pairing a shock-absorbing flip cover with tempered glass provides 360-degree defense.',
    content: [
      'Most smartphone screen cracks happen when a phone lands on its corner or face-down on rough concrete. A screen protector absorbs direct front impact, while a raised-bezel flip cover cushions the chassis and camera bump.',
      'Our Decorate Me Kit and Flip Cover collections are engineered to work together with our tempered glass without edge lifting.',
    ],
  },
  {
    id: 'b2b-retail-inventory',
    category: 'Industry Updates',
    date: 'November 25, 2026',
    readTime: '4 min read',
    title: 'Smart Inventory Tips for Mobile Accessory Retailers in 2026',
    excerpt:
      'How local mobile shops use ApexGuard Business bulk ordering to stock fast-moving models without dead inventory.',
    content: [
      'With dozens of smartphone launches every quarter, keeping the right tempered glass and cover SKUs on hand is one of the biggest challenges for retail stores.',
      'ApexGuard Business lets verified retailers place bulk orders by exact model, track GST invoices, and replenish top-selling SKUs directly from one dashboard.',
    ],
  },
]

export default function BlogPage() {
  const [articles, setArticles] = useState(ARTICLES)
  const [heading, setHeading] = useState('Device Care Guides, News & Industry Updates')
  const [subheading, setSubheading] = useState(
    'Knowledge-sharing articles on smartphone protection, retail trends, and updates from the ApexGuard team.'
  )
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [activeArticle, setActiveArticle] = useState(null)

  useEffect(() => {
    let active = true
    fetchCmsSection('blog', null).then((data) => {
      if (!active || !data) return
      if (data.heading) setHeading(data.heading)
      if (data.subheading) setSubheading(data.subheading)
      if (Array.isArray(data.posts) && data.posts.length > 0) {
        setArticles(
          data.posts.map((p, idx) => ({
            id: p.id || `post-${idx}`,
            category: p.category || 'General',
            date: p.publishedAt || p.date || '',
            readTime: p.readTime || '3 min read',
            title: p.title || '',
            excerpt: p.excerpt || '',
            content: Array.isArray(p.content)
              ? p.content
              : String(p.content || '')
                  .split(/\n+/)
                  .filter(Boolean),
          }))
        )
      }
    })
    return () => {
      active = false
    }
  }, [])

  const categories = ['All', ...Array.from(new Set(articles.map((a) => a.category).filter(Boolean)))]

  const filtered =
    selectedCategory === 'All'
      ? articles
      : articles.filter((a) => a.category === selectedCategory)

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      {/* Hero Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Blog &amp; Insights
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            {heading}
          </h1>
          <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto">
            {subheading}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-[1140px] w-full mx-auto px-6 py-12 space-y-8">
        {/* Category Filters */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#4361EE] text-white border-[#4361EE]'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((article) => (
            <article
              key={article.id}
              className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 sm:p-7 flex flex-col justify-between gap-4 hover:border-blue-200 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-blue-50 text-[#4361EE]">
                    {article.category}
                  </span>
                  <span className="text-gray-400 font-medium">
                    {article.date} · {article.readTime}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-gray-900 m-0 leading-snug">
                  {article.title}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                  {article.excerpt}
                </p>
              </div>
              <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActiveArticle(article)}
                  className="text-xs font-bold text-[#4361EE] hover:underline bg-transparent border-none cursor-pointer p-0"
                >
                  Read Article →
                </button>
              </div>
            </article>
          ))}
        </div>
      </main>

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#4361EE]">
                  {activeArticle.category}
                </span>
                <span className="text-gray-400">{activeArticle.date}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold border-none cursor-pointer"
              >
                Close
              </button>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 m-0 leading-snug">
              {activeArticle.title}
            </h2>
            <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
              {(Array.isArray(activeArticle.content)
                ? activeArticle.content
                : [String(activeArticle.content || '')]
              ).map((para, idx) => (
                <p key={idx} className="m-0">
                  {para}
                </p>
              ))}
            </div>
            <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
              <Link
                href="/book"
                className="px-5 py-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs font-bold no-underline"
              >
                Explore Products →
              </Link>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-bold cursor-pointer"
              >
                Done Reading
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  )
}
