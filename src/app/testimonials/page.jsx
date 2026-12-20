'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'motion/react'
import Footer from '../_components/Footer'
import { TESTIMONIALS_DATA } from '../_components/TestimonialsMarquee'
import { fetchCmsSection } from '../_lib/cmsApi'

const FILTERS = ['All', 'Doorstep Installation', 'Individual', 'Business']

function getInitials(name) {
  return String(name || 'A')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState(TESTIMONIALS_DATA)
  const [cmsHeading, setCmsHeading] = useState('')
  const [cmsSubheading, setCmsSubheading] = useState('')
  const [filter, setFilter] = useState('All')
  const [activeIndex, setActiveIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    let active = true
    fetchCmsSection('testimonials', null).then((data) => {
      if (!active || !data) return
      if (data.heading) setCmsHeading(data.heading)
      if (data.subheading) setCmsSubheading(data.subheading)
      if (Array.isArray(data.items) && data.items.length > 0) {
        setTestimonials(
          data.items.map((t, i) => ({
            id: t.id || i + 1,
            name: t.name || 'Customer',
            city: t.city || t.role || 'India',
            type: t.type || t.tag || 'Doorstep Installation',
            rating: Number(t.rating) || 5,
            product: t.product || '',
            quote: t.quote || '',
          }))
        )
        setActiveIndex(0)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const visible =
    filter === 'All'
      ? testimonials
      : testimonials.filter((t) =>
          String(t.type || '').toLowerCase().includes(filter.toLowerCase())
        )

  const total = visible.length
  const safeIndex = total > 0 ? activeIndex % total : 0
  const current = visible[safeIndex] || visible[0]

  const handleNext = useCallback(() => {
    if (total <= 1) return
    setDirection(1)
    setActiveIndex((prev) => (prev + 1) % total)
  }, [total])

  const handlePrev = useCallback(() => {
    if (total <= 1) return
    setDirection(-1)
    setActiveIndex((prev) => (prev - 1 + total) % total)
  }, [total])

  useEffect(() => {
    if (isPaused || total <= 1) return
    const timer = setInterval(handleNext, 3500)
    return () => clearInterval(timer)
  }, [isPaused, total, handleNext])

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      {/* Hero Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Testimonials &amp; Reviews
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            Loved by Smartphone Users &amp; Retail Partners
          </h1>
          <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto">
            Real stories, verified ratings, and doorstep installation experiences from ApexGuard customers across India.
          </p>

          {/* Rating Summary Pill */}
          <div className="pt-2 flex items-center justify-center gap-3 flex-wrap">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
              <span className="text-amber-500 text-sm">★★★★★</span>
              <span>4.9 / 5 Average Customer Rating</span>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
              <span>✓ 1,000+ Bubble-Free Installations</span>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-[1140px] w-full mx-auto px-6 py-12 space-y-8">
        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFilter(f)
                setActiveIndex(0)
              }}
              className={`px-4 py-2 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                filter === f
                  ? 'bg-[#4361EE] text-white border-[#4361EE]'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Single Auto-Sliding Split-Pane Card (Blue Gradient Theme) */}
        {current && (
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="rounded-2xl overflow-hidden border border-blue-400/25 bg-gradient-to-br from-[#172554] via-[#2746c9] to-[#4361EE] text-white shadow-[0_20px_50px_rgba(67,97,238,0.28)] grid grid-cols-1 md:grid-cols-12 min-h-[340px] sm:min-h-[380px]"
          >
            {/* Left Main Quote Stage */}
            <div className="md:col-span-8 lg:col-span-9 relative p-7 sm:p-12 flex flex-col justify-between overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -left-16 w-[460px] h-[460px] rounded-full bg-[radial-gradient(circle,rgba(191,219,254,0.28)_0%,rgba(147,197,253,0.1)_48%,transparent_72%)]"
              />

              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={current.id}
                  custom={direction}
                  initial={{ opacity: 0, x: direction * 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction * -40 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex flex-col justify-between h-full gap-8"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center -space-x-2">
                      <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-xs border border-white/30 flex items-center justify-center text-xs font-bold text-white shadow-md">
                        {getInitials(current.name)}
                      </div>
                      <div className="w-10 h-10 rounded-full bg-white text-[#4361EE] border border-white/50 flex items-center justify-center text-xs font-black shadow-md">
                        ★{current.rating}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-50 bg-white/15 border border-white/25 px-2.5 py-1 rounded-full">
                      {current.type}
                    </span>
                  </div>

                  <blockquote className="m-0 text-lg sm:text-2xl lg:text-[27px] font-medium leading-[1.35] tracking-tight text-white max-w-3xl">
                    &ldquo;{current.quote}&rdquo;
                  </blockquote>

                  <div className="space-y-0.5">
                    <div className="text-sm font-semibold text-white">{current.name}</div>
                    <div className="text-xs text-blue-100/80">
                      {current.city} · {current.product}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right Control Column */}
            <div className="md:col-span-4 lg:col-span-3 border-t md:border-t-0 md:border-l border-white/15 flex flex-col justify-between bg-[#111c44]/45 backdrop-blur-xs">
              <div className="px-6 py-5 flex items-center justify-between border-b border-white/15 md:border-b-0">
                <span className="font-mono text-[11px] tracking-widest text-blue-100/85">
                  {safeIndex + 1} OF {total} {'//'}
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-blue-200/75">
                  {isPaused ? 'PAUSED' : 'AUTO'}
                </span>
              </div>

              <div className="flex flex-col border-t border-white/15">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="w-full px-6 py-4 flex items-center justify-between text-xs sm:text-sm font-medium text-blue-100/80 hover:text-white hover:bg-white/10 transition-colors bg-transparent border-none cursor-pointer"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.15)' }}
                >
                  <span className="text-base leading-none">←</span>
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full px-6 py-4 flex items-center justify-between text-xs sm:text-sm font-semibold text-white hover:bg-white/10 transition-colors bg-transparent border-none cursor-pointer"
                >
                  <span>Next</span>
                  <span className="text-base leading-none">→</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom CTA */}
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-gray-900 m-0">
              Ready for Bubble-Free Protection?
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 m-0">
              Select your phone model and book a doorstep installation in minutes.
            </p>
          </div>
          <Link
            href="/book"
            className="px-6 py-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs sm:text-sm font-bold no-underline text-center shrink-0"
          >
            Book Installation →
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  )
}
