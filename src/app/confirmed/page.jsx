'use client'

import { Suspense, useEffect, useRef, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCart } from '../_context/CartContext'

function ConfirmedOrderContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryOrderNumber = searchParams?.get('orderNumber')
  const clearCartType = searchParams?.get('clearCartType')
  const { clearCart, refreshCart } = useCart()
  const hasClearedCartRef = useRef(false)

  useEffect(() => {
    if (hasClearedCartRef.current) return
    if (clearCartType === 'consumer' || clearCartType === 'business') {
      hasClearedCartRef.current = true
      clearCart(clearCartType).catch(() => refreshCart(clearCartType))
    }
  }, [clearCartType, clearCart, refreshCart])

  const savedBookingRaw = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return localStorage.getItem('screencare_booking')
      } catch {
        return null
      }
    },
    () => null
  )

  let savedBooking = null
  if (savedBookingRaw) {
    try {
      const parsed = JSON.parse(savedBookingRaw)
      if (!queryOrderNumber || parsed?.bookingId === queryOrderNumber) {
        savedBooking = parsed
      }
    } catch {}
  }

  const orderNumber = queryOrderNumber || savedBooking?.bookingId || 'SC-100001'
  const formattedOrderNo = orderNumber.startsWith('#') ? orderNumber : `#${orderNumber}`

  const trackHref = `/track?bookingId=${encodeURIComponent(orderNumber)}${
    savedBooking?.phoneName ? `&phone=${encodeURIComponent(savedBooking.phoneName)}` : ''
  }${savedBooking?.protectorName ? `&protector=${encodeURIComponent(savedBooking.protectorName)}` : ''}${
    savedBooking?.totalPrice ? `&price=${encodeURIComponent(String(savedBooking.totalPrice))}` : ''
  }`

  return (
    <div className="min-h-screen bg-[#f8f9fb] font-sans">
      {/* Top Back Bar */}
      <div className="bg-white border-b border-gray-200/80">
        <div className="max-w-[1140px] mx-auto px-6 py-3.5">
          <button
            type="button"
            onClick={() => router.push('/book')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-800 hover:text-[#2563EB] bg-transparent border-none cursor-pointer p-0"
          >
            <span>←</span>
            <span>Back</span>
          </button>
        </div>
      </div>

      {/* Centered Confirmation Card */}
      <div className="px-4 py-14 sm:py-20 flex items-center justify-center">
        <div className="w-full max-w-[540px] bg-white rounded-2xl border border-gray-200/90 shadow-xs px-8 py-12 sm:px-12 sm:py-14 text-center">
          {/* Green Scalloped Checkmark Badge with Gold Confetti */}
          <div className="relative w-28 h-24 mx-auto mb-5 flex items-center justify-center">
            <svg
              viewBox="0 0 140 110"
              className="w-full h-full"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Confetti */}
              <path d="M22 22 L30 16 L33 21 L25 27 Z" fill="#D97706" />
              <path d="M40 8 L45 16 L39 19 L34 11 Z" fill="#F59E0B" />
              <path d="M102 10 L110 15 L106 20 L98 15 Z" fill="#F59E0B" />
              <path d="M114 34 L123 30 L125 36 L116 40 Z" fill="#B45309" />
              <path d="M112 66 L121 71 L117 77 L108 72 Z" fill="#F59E0B" />
              <path d="M100 84 L107 92 L101 96 L94 88 Z" fill="#D97706" />
              <path d="M22 72 L31 67 L34 73 L25 78 Z" fill="#F59E0B" />
              <path d="M36 88 L43 96 L37 100 L30 92 Z" fill="#B45309" />
              <circle cx="52" cy="14" r="2.2" fill="#FBBF24" />
              <circle cx="92" cy="15" r="2.2" fill="#FBBF24" />
              <circle cx="24" cy="48" r="2.2" fill="#D97706" />
              <circle cx="118" cy="54" r="2.2" fill="#FBBF24" />

              {/* Scalloped Green Badge */}
              <path
                d="M70 16 L78 23 L88 21 L92 30 L101 33 L100 43 L106 51 L100 59 L101 69 L92 72 L88 81 L78 79 L70 86 L62 79 L52 81 L48 72 L39 69 L40 59 L34 51 L40 43 L39 33 L48 30 L52 21 L62 23 Z"
                fill="#10B981"
              />
              {/* Checkmark */}
              <path
                d="M57 52 L66 61 L84 43"
                stroke="#FFFFFF"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#2563EB] tracking-tight mb-2">
            Order Placed Successfully!
          </h1>
          <p className="text-sm sm:text-base font-bold text-gray-900 m-0">
            Thank You for your order
          </p>
          <p className="text-sm sm:text-base font-bold text-gray-900 mt-0.5 mb-8">
            Your order no is{' '}
            <span className="text-[#2563EB]">{formattedOrderNo}</span>
          </p>

          <div className="flex flex-col items-center gap-3.5 max-w-[260px] mx-auto">
            <Link
              href={trackHref}
              className="w-full py-3.5 px-6 rounded-full bg-[#2563EB] hover:bg-[#1d4ed8] text-white font-bold text-sm shadow-sm transition-colors no-underline text-center"
            >
              Track Order
            </Link>
            <Link
              href="/book"
              className="w-full py-3 px-6 rounded-full bg-white hover:bg-blue-50/40 border border-gray-300 text-[#2563EB] font-bold text-sm transition-colors no-underline text-center"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ConfirmedPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center">
          <div className="w-9 h-9 border-3 border-blue-200 border-t-[#2563EB] rounded-full animate-spin" />
        </div>
      }
    >
      <ConfirmedOrderContent />
    </Suspense>
  )
}
