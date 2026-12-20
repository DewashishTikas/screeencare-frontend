'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'motion/react'
import { fetchCmsSection } from '../_lib/cmsApi'

export const TESTIMONIALS_DATA = [
  {
    id: 1,
    name: 'Aarav Mehta',
    city: 'Mumbai',
    type: 'Doorstep Installation',
    rating: 5,
    product: '9H Edge-to-Edge Tempered Glass',
    quote:
      'The technician arrived on time, cleaned the display with dust-free strips, and applied the tempered glass in under 10 minutes. Zero bubbles and perfect alignment.',
  },
  {
    id: 2,
    name: 'Priya Nair',
    city: 'Bengaluru',
    type: 'Individual',
    rating: 5,
    product: 'MagSafe Matte Flip Cover + Free Sticker',
    quote:
      'Loved the model-specific catalog and the Top-10 free sticker offer. The flip cover fits my phone snugly and the doorstep delivery was super smooth.',
  },
  {
    id: 3,
    name: 'Rohan Kulkarni',
    city: 'Pune',
    type: 'Business',
    rating: 5,
    product: 'Bulk Tempered Glass Order (50 Units)',
    quote:
      'As a retail shop owner, ApexGuard Business makes restocking tempered glass for new phone models effortless. Clean GST invoicing and consistent quality.',
  },
  {
    id: 4,
    name: 'Sneha Verma',
    city: 'Delhi NCR',
    type: 'Doorstep Installation',
    rating: 5,
    product: 'Privacy Tempered Glass',
    quote:
      'I used to ruin DIY screen protectors with dust every single time. Booking a doorstep technician through ApexGuard saved me both time and money.',
  },
  {
    id: 5,
    name: 'Karan Patel',
    city: 'Ahmedabad',
    type: 'Individual',
    rating: 4,
    product: 'Decorate Me Kit + Lens Guard',
    quote:
      'Great finish on the 3M skin wrap and camera ring guard. Tracking my order and checking the tax invoice from my account was straightforward.',
  },
  {
    id: 6,
    name: 'Vikram Joshi',
    city: 'Hyderabad',
    type: 'Business',
    rating: 5,
    product: 'Corporate Fleet Protection',
    quote:
      'We outfitted 30+ company delivery phones with tempered glass and rugged covers. Reliable stock availability and prompt support.',
  },
]

function getInitials(name) {
  return String(name || 'A')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export default function TestimonialsMarquee() {
  const [items, setItems] = useState(TESTIMONIALS_DATA)
  const [heading, setHeading] = useState('Trusted by Smartphone Users Across India')
  const [activeIndex, setActiveIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    let active = true
    fetchCmsSection('testimonials', null).then((data) => {
      if (!active || !data) return
      if (data.heading) setHeading(data.heading)
      if (Array.isArray(data.items) && data.items.length > 0) {
        setItems(
          data.items.map((t, i) => ({
            id: t.id || i + 1,
            name: t.name || 'Customer',
            city: t.city || t.role || 'India',
            type: t.type || t.tag || 'Verified Review',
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

  const total = items.length
  const current = items[activeIndex % total] || items[0]

  const handleNext = useCallback(() => {
    setDirection(1)
    setActiveIndex((prev) => (prev + 1) % total)
  }, [total])

  const handlePrev = useCallback(() => {
    setDirection(-1)
    setActiveIndex((prev) => (prev - 1 + total) % total)
  }, [total])

  useEffect(() => {
    if (isPaused || total <= 1) return
    const timer = setInterval(handleNext, 3500)
    return () => clearInterval(timer)
  }, [isPaused, total, handleNext])

  return (
    <section className="py-16 sm:py-20 bg-[#f8f9fb] border-t border-gray-200/80 font-sans">
      <div className="max-w-[1200px] w-full mx-auto px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3 py-1 rounded-full">
              Customer Stories
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight m-0">
              {heading}
            </h2>
          </div>
          <Link
            href="/testimonials"
            className="text-xs sm:text-sm font-bold text-[#4361EE] hover:underline no-underline shrink-0"
          >
            View all reviews →
          </Link>
        </div>

        {/* Split-Pane Editorial Auto-Sliding Testimonial Card (Blue Gradient Theme) */}
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="rounded-2xl overflow-hidden border border-blue-400/25 bg-gradient-to-br from-[#172554] via-[#2746c9] to-[#4361EE] text-white shadow-[0_20px_50px_rgba(67,97,238,0.28)] grid grid-cols-1 md:grid-cols-12 min-h-[340px] sm:min-h-[380px]"
        >
          {/* Left Main Quote Stage */}
          <div className="md:col-span-8 lg:col-span-9 relative p-7 sm:p-12 flex flex-col justify-between overflow-hidden">
            {/* Soft Ambient Blue Spotlight Glow */}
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
                {/* Overlapping Reviewer Avatar & Brand/Rating Badge */}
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

                {/* Main Quote */}
                <blockquote className="m-0 text-lg sm:text-2xl lg:text-[27px] font-medium leading-[1.35] tracking-tight text-white max-w-3xl">
                  &ldquo;{current.quote}&rdquo;
                </blockquote>

                {/* Author & Product */}
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-white">{current.name}</div>
                  <div className="text-xs text-blue-100/80">
                    {current.city}{current.product ? ` · ${current.product}` : ''}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Control Column */}
          <div className="md:col-span-4 lg:col-span-3 border-t md:border-t-0 md:border-l border-white/15 flex flex-col justify-between bg-[#111c44]/45 backdrop-blur-xs">
            {/* Top Counter */}
            <div className="px-6 py-5 flex items-center justify-between border-b border-white/15 md:border-b-0">
              <span className="font-mono text-[11px] tracking-widest text-blue-100/85">
                {activeIndex + 1} OF {total} {'//'}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-blue-200/75">
                {isPaused ? 'PAUSED' : 'AUTO'}
              </span>
            </div>

            {/* Bottom Previous / Next Stacked Controls */}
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
      </div>
    </section>
  )
}
