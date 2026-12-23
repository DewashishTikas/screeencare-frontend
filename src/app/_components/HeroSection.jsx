'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useAuth } from '../_context/AuthContext'
import { fetchActiveOfferStatus } from '../_lib/offerApi'
import { fetchCmsSection } from '../_lib/cmsApi'

const CAROUSEL_IMAGES = [
  { src: '/carousal1.webp', alt: 'Doorstep screen protector installation' },
  { src: '/carousal2.webp', alt: 'Precision tempered glass alignment' },
  { src: '/carousal3.webp', alt: 'Protective flip covers and mobile accessories' },
]

export default function HeroSection() {
  const router = useRouter()
  const { user } = useAuth()
  const [isCheckingAuth, setIsCheckingAuth] = useState(false)
  const [toastMessage, setToastMessage] = useState(null)
  const [toastTitle, setToastTitle] = useState('Please Sign In')
  const [activeSlide, setActiveSlide] = useState(0)
  const [isOfferOn, setIsOfferOn] = useState(false)
  const [homeCms, setHomeCms] = useState(null)

  useEffect(() => {
    let active = true
    fetchCmsSection('home', null).then((data) => {
      if (active && data) setHomeCms(data)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (user?.role === 'admin') {
      router.replace('/admin')
    } else if (user?.role === 'technician') {
      router.replace('/technician')
    }
  }, [user, router])

  useEffect(() => {
    let active = true
    const checkOffer = async () => {
      try {
        const json = await fetchActiveOfferStatus()
        if (active && (json?.isOfferAlive || json?.isOfferOn)) {
          setIsOfferOn(true)
        }
      } catch {
        // Ignore errors; hide Explore Stickers when offer check fails
      }
    }
    checkOffer()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % CAROUSEL_IMAGES.length)
    }, 3500)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(null), 5000)
    return () => clearTimeout(timer)
  }, [toastMessage])

  const handleIndividualClick = async () => {
    try {
      setIsCheckingAuth(true)
      const backendUrl = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'
      const res = await fetch(`${backendUrl}/auth`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (res.ok) {
        const userData = await res.json()
        if (userData && (userData.email || userData.name || userData.role)) {
          // User is authenticated -> show booking section step 1 for individual
          if (typeof window !== 'undefined') {
            localStorage.setItem('screencare_order_type', 'consumer')
          }
          router.push('/book?step=1')
          return
        }
      }

      // Not logged in -> show toast and redirect to login page
      setToastTitle('Please Sign In')
      setToastMessage('Please log in to continue with your booking.')
      setTimeout(() => {
        router.push('/login?redirect=/book?step=1&message=' + encodeURIComponent('Please sign in to proceed with your booking.'))
      }, 1200)
    } catch (error) {
      console.error('Auth check error:', error)
      setToastMessage('Please log in to continue with your booking.')
      setTimeout(() => {
        router.push('/login?redirect=/book?step=1&message=' + encodeURIComponent('Please sign in to proceed with your booking.'))
      }, 1200)
    } finally {
      setIsCheckingAuth(false)
    }
  }

  return (
    <section id="book-installation" className="bg-gray-50 py-16 px-6 md:py-20 sm:py-10 sm:px-4">
      <div id="hero" className="sr-only" />
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-15 items-center">
        {/* ── Left column ── */}
        <motion.div
          className="flex flex-col"
          initial={{ opacity: 0, x: -60 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          {homeCms?.announcementBanner ? (
            <div className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-[#4361EE]">
              {homeCms.announcementBanner}
            </div>
          ) : null}

          {/* Heading */}
          <h1 className="text-[44px] max-md:text-[34px] max-sm:text-[28px] font-bold leading-[1.15] tracking-tight text-gray-900 mb-3 font-heading">
            {homeCms?.heroTitle || (
              <>
                A screen protector,<br />
                fitted at your doorstep.  
              </>
            )}
          </h1>

          {/* Big Tagline Below Heading */}
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#4361EE] mb-4 font-heading">
            {homeCms?.heroBadge || 'Guard it, Style it, Love it'}
          </p>

          {/* Description */}
          <p className="text-base leading-relaxed text-gray-500 mb-7 max-w-[420px]">
            {homeCms?.heroSubtitle ||
              'Choose a compatible protector, pick a convenient time, and get certified professional installation at your doorstep within 60 minutes.'}
          </p>

          {/* Buttons: For Individual, For Business & Explore Stickers (when offer is ON) */}
          <motion.div
            className="flex flex-wrap items-center gap-3.5 mb-9 max-sm:flex-col max-sm:items-stretch"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            {/* For Individual Button */}
            <button
              type="button"
              onClick={handleIndividualClick}
              disabled={isCheckingAuth}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-[#4361EE] hover:bg-[#3451de] text-white rounded-3xl text-sm font-semibold shadow-[0_2px_10px_rgba(67,97,238,0.3)] hover:shadow-[0_4px_16px_rgba(67,97,238,0.4)] hover:-translate-y-0.5 transition-all cursor-pointer border-none disabled:opacity-80 disabled:cursor-wait"
            >
              {isCheckingAuth ? (
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              )}
              <span>{isCheckingAuth ? 'Verifying...' : (homeCms?.ctaPrimaryText || 'For Individual')}</span>
            </button>

            {/* For Business Button */}
            <Link
              href="/business"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  localStorage.setItem('screencare_order_type', 'business')
                }
              }}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-white text-gray-800 border border-gray-300 hover:border-gray-400 hover:bg-gray-50 rounded-3xl text-sm font-semibold shadow-xs hover:-translate-y-0.5 transition-all cursor-pointer no-underline"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              </svg>
              <span>{homeCms?.ctaSecondaryText || 'For Business'}</span>
            </Link>

            {/* Explore Stickers Button (shown only when offer is ON) */}
            {isOfferOn && (
              <Link
                href="/offers"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-3xl text-sm font-semibold shadow-sm hover:-translate-y-0.5 transition-all no-underline"
              >
                <span>✨</span>
                <span>Explore Stickers</span>
              </Link>
            )}
          </motion.div>

          {/* Features */}
          <motion.div
            className="flex gap-10 max-sm:flex-col max-sm:gap-4"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.55 }}
          >
            <div className="flex flex-col gap-0.5">
              <strong className="text-sm font-semibold text-gray-900">Compatible</strong>
              <span className="text-[13px] text-gray-400">device matching</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <strong className="text-sm font-semibold text-gray-900">Transparent</strong>
              <span className="text-[13px] text-gray-400">upfront pricing</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <strong className="text-sm font-semibold text-gray-900">Convenient</strong>
              <span className="text-[13px] text-gray-400">appointment slots</span>
            </div>
          </motion.div>
        </motion.div>

        {/* ── Right column ── */}
        <motion.div
          className="flex flex-col gap-3"
          initial={{ opacity: 0, x: 60 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: 'easeOut', delay: 0.15 }}
        >
          <div className="rounded-2xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.08)] bg-white">
            <div className="relative w-full h-[400px] sm:h-[520px] overflow-hidden bg-white group">
              <motion.div
                className="flex h-full w-full"
                animate={{ x: `-${activeSlide * 100}%` }}
                transition={{ duration: 0.55, ease: [0.25, 0.8, 0.25, 1] }}
              >
                {CAROUSEL_IMAGES.map((img, idx) => (
                  <div
                    key={img.src}
                    className={`relative min-w-full h-full shrink-0`}
                  >
                    <div className="relative w-full h-full rounded-xl overflow-hidden">
                      <Image
                        src={img.src}
                        alt={img.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 560px"
                        quality={70}
                        className="object-cover"
                        priority={idx === 0}
                      />
                    </div>
                  </div>
                ))}
              </motion.div>

              {/* Prev / Next Controls */}
              <button
                type="button"
                onClick={() =>
                  setActiveSlide((prev) => (prev - 1 + CAROUSEL_IMAGES.length) % CAROUSEL_IMAGES.length)
                }
                aria-label="Previous slide"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center border-none cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity text-sm font-bold"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev + 1) % CAROUSEL_IMAGES.length)}
                aria-label="Next slide"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center border-none cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity text-sm font-bold"
              >
                ›
              </button>

              {/* Dot Indicators */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/35 backdrop-blur-xs px-2.5 py-1 rounded-full">
                {CAROUSEL_IMAGES.map((img, idx) => (
                  <button
                    key={img.src}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-2 rounded-full border-none cursor-pointer transition-all ${
                      idx === activeSlide ? 'w-5 bg-white' : 'w-2 bg-white/55 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── Toast Notification (Not Logged In) ── */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3.5 px-6 py-4 bg-gray-900/95 backdrop-blur-md text-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.4)] border border-gray-700/60 font-sans pointer-events-auto"
          >
            <div className="w-9 h-9 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-bold text-white m-0 leading-tight">{toastTitle}</p>
              <p className="text-xs text-gray-300 m-0 mt-0.5">{toastMessage}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
