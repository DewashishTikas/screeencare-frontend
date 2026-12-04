'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function OfferModal() {
  const [offer, setOffer] = useState(null)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    let active = true
    const checkOfferStatus = async () => {
      try {
        const backendUrl = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'
        const res = await fetch(`${backendUrl}/offers/active`, {
          credentials: 'include',
          cache: 'no-store',
        })
        if (!res.ok) return
        const json = await res.json().catch(() => ({}))
        if (!active) return
        if (json?.isOfferOn && json?.data) {
          setOffer(json.data)
          setIsOpen(true)
        }
      } catch {
        // Silently ignore network errors; do not show offer modal when unavailable
      }
    }

    checkOfferStatus()
    return () => {
      active = false
    }
  }, [])

  if (!isOpen || !offer) {
    return null
  }

  const maxRedemptions = Number(offer.maxRedemptions || 10)
  const redeemedCount = Number(offer.redeemedCount || 0)
  const remainingSlots = Math.max(0, Number(offer.remainingSlots ?? maxRedemptions - redeemedCount))
  const progressPct = Math.min(100, Math.round((redeemedCount / maxRedemptions) * 100))

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="top-10-offer-title"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-gray-100 overflow-hidden">
        {/* Top Accent Banner */}
        <div className="bg-gradient-to-r from-[#4361EE] via-indigo-600 to-purple-600 px-6 py-5 text-white">
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close offer modal"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center border-none cursor-pointer text-lg leading-none"
          >
            ×
          </button>

          <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold tracking-wider uppercase mb-2.5">
            <span>🎁</span>
            <span>{offer.badge || 'TOP 10 OFFER'}</span>
          </div>

          <h2 id="top-10-offer-title" className="text-xl sm:text-2xl font-extrabold leading-snug">
            {offer.title || 'Free Phone Stickers for Top 10 Buyers!'}
          </h2>
          <p className="mt-1 text-sm text-blue-100">
            {offer.subtitle || 'Limited to the first 10 customers only'}
          </p>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="rounded-2xl bg-blue-50/70 border border-blue-100 p-4 space-y-2">
            <p className="text-sm sm:text-base font-semibold text-gray-900 leading-relaxed">
              If you purchase a <span className="text-[#4361EE] font-bold">Tempered Glass</span> or{' '}
              <span className="text-[#4361EE] font-bold">Flip Cover</span> among our top{' '}
              {maxRedemptions} members, you will receive{' '}
              <span className="text-purple-700 font-bold">free phone stickers</span>!
            </p>
            <p className="inline-block text-[11px] font-bold text-amber-800 bg-amber-100/80 border border-amber-200 px-2.5 py-0.5 rounded-full">
              For Individual Customers Only — Not applicable for Business orders
            </p>
            {offer.description && (
              <p className="text-xs text-gray-600">{offer.description}</p>
            )}
          </div>

          {/* Slots Progress */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-gray-600">
                {redeemedCount} of {maxRedemptions} claimed
              </span>
              <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                {remainingSlots} {remainingSlots === 1 ? 'spot' : 'spots'} left
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4361EE] to-purple-600 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <Link
              href="/book"
              onClick={() => setIsOpen(false)}
              className="flex-1 text-center px-5 py-3 rounded-xl bg-[#4361EE] hover:bg-[#3651d4] text-white text-sm font-bold no-underline transition-colors shadow-sm"
            >
              Shop Tempered Glass / Flip Cover
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-4 py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold cursor-pointer"
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
