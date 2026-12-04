'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCart } from '../_context/CartContext'
import { useAuth } from '../_context/AuthContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

export default function OffersPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { items: cartItems, freeSticker, claimFreeSticker, setCartCustomerType } = useCart()

  useEffect(() => {
    setCartCustomerType('consumer')
  }, [setCartCustomerType])

  const hasQualifyingCartItem = Array.isArray(cartItems) && cartItems.some((item) => {
    const text = `${item.category?.name || ''} ${item.name || ''} ${item.sku || ''}`.toLowerCase()
    return (
      text.includes('glass') ||
      text.includes('tempered') ||
      text.includes('flip') ||
      text.includes('cover') ||
      text.includes('tg-') ||
      text.includes('fc-')
    )
  })

  const [stickers, setStickers] = useState([])
  const [offerInfo, setOfferInfo] = useState(null)
  const [isOfferOn, setIsOfferOn] = useState(true)
  const [alreadyRedeemed, setAlreadyRedeemed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [activeIndex, setActiveIndex] = useState(0)
  const [claiming, setClaiming] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'error') => {
    setToast({ message, type })
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    let active = true
    const fetchStickers = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/offers/stickers`, {
          credentials: 'include',
          cache: 'no-store',
        })
        const json = await res.json().catch(() => ({}))
        if (!active) return
        if (!res.ok || !json?.isOfferOn) {
          setIsOfferOn(false)
          setAlreadyRedeemed(Boolean(json?.alreadyRedeemed))
          setStickers([])
          setOfferInfo(null)
          showToast(
            json?.message ||
              'Someone else purchased the item before you! The Top-10 free sticker offer has ended.',
            'error'
          )
          return
        }
        setIsOfferOn(true)
        setOfferInfo(json.offer || null)
        setStickers(Array.isArray(json.data) ? json.data : [])
        setActiveIndex(0)
      } catch {
        if (!active) return
        setIsOfferOn(false)
        setStickers([])
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchStickers()
    return () => {
      active = false
    }
  }, [showToast])

  const handlePrev = () => {
    if (stickers.length <= 1) return
    setActiveIndex((prev) => (prev - 1 + stickers.length) % stickers.length)
  }

  const handleNext = () => {
    if (stickers.length <= 1) return
    setActiveIndex((prev) => (prev + 1) % stickers.length)
  }

  const activeSticker = stickers[activeIndex] || null
  const isAlreadySelectedInCart = Boolean(
    freeSticker?.stickerId &&
      activeSticker?._id &&
      String(freeSticker.stickerId) === String(activeSticker._id)
  )

  const handleAddStickerToCart = async () => {
    if (!activeSticker) return
    if (!user) {
      router.push('/login?redirect=/offers')
      return
    }
    if (!hasQualifyingCartItem) {
      showToast('Please add a Tempered Glass or Flip Cover to your Individual cart first.', 'error')
      return
    }
    try {
      setClaiming(true)
      const res = await claimFreeSticker(activeSticker._id, 'consumer')
      showToast(
        res?.switched
          ? `Switched to ${activeSticker.name}! Your previous sticker was replaced.`
          : `${activeSticker.name} added to your cart (Free Gift)!`,
        'success'
      )
    } catch (err) {
      if (err?.offerCancelled) {
        setIsOfferOn(false)
        setStickers([])
        showToast(
          err.message ||
            'Someone else purchased the item before you! The Top-10 offer has been cancelled.',
          'error'
        )
      } else {
        showToast(err.message || 'Could not add sticker to cart', 'error')
      }
    } finally {
      setClaiming(false)
    }
  }

  // Build visible window around activeIndex (prev, active, next, next+1) matching carousel layout
  const getCarouselSlots = () => {
    if (stickers.length === 0) return []
    if (stickers.length === 1) return [{ sticker: stickers[0], idx: 0, isCenter: true }]
    if (stickers.length === 2) {
      return [
        { sticker: stickers[activeIndex], idx: activeIndex, isCenter: true },
        {
          sticker: stickers[(activeIndex + 1) % 2],
          idx: (activeIndex + 1) % 2,
          isCenter: false,
        },
      ]
    }
    const prevIdx = (activeIndex - 1 + stickers.length) % stickers.length
    const nextIdx = (activeIndex + 1) % stickers.length
    const slots = [
      { sticker: stickers[prevIdx], idx: prevIdx, isCenter: false, pos: 'left' },
      { sticker: stickers[activeIndex], idx: activeIndex, isCenter: true, pos: 'center' },
      { sticker: stickers[nextIdx], idx: nextIdx, isCenter: false, pos: 'right' },
    ]
    if (stickers.length >= 4) {
      const next2Idx = (activeIndex + 2) % stickers.length
      slots.push({ sticker: stickers[next2Idx], idx: next2Idx, isCenter: false, pos: 'far-right' })
    }
    return slots
  }

  const slots = getCarouselSlots()

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-20 font-sans">
      {/* Toast */}
      {toast && (
        <div
          role="alert"
          className={`fixed top-20 right-4 z-50 max-w-sm text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-3 text-xs sm:text-sm font-bold ${
            toast.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        >
          <span className="shrink-0">{toast.type === 'success' ? '✓' : '⚠️'}</span>
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
            className="text-white/80 hover:text-white bg-transparent border-none cursor-pointer text-base leading-none"
          >
            ×
          </button>
        </div>
      )}

      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-8">
        {/* Offer Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-3 py-1 rounded-full mb-2">
            Free Sticker Reward
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
            {offerInfo?.title || 'Choose Your Free Phone Sticker'}
          </h1>
          <p className="mt-1.5 text-sm text-gray-500">
            {offerInfo
              ? `Only ${offerInfo.remainingSlots} of ${offerInfo.maxRedemptions} spots left — pick 1 sticker to add to your cart for free.`
              : 'Pick 1 sticker to add to your cart for free.'}
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-4 py-10">
            <div className="hidden sm:block w-44 h-60 rounded-2xl bg-gray-200 animate-pulse" />
            <div className="w-60 h-80 sm:w-72 sm:h-96 rounded-2xl bg-gray-200 animate-pulse" />
            <div className="hidden sm:block w-44 h-60 rounded-2xl bg-gray-200 animate-pulse" />
          </div>
        ) : !isOfferOn || stickers.length === 0 ? (
          <div className="max-w-md mx-auto bg-white rounded-3xl border border-gray-200 p-8 text-center shadow-sm space-y-4">
            <div className="text-4xl">{alreadyRedeemed ? '🎁' : '😔'}</div>
            <h2 className="text-lg font-extrabold text-gray-900">
              {alreadyRedeemed ? 'Offer Already Claimed' : 'Offer Ended'}
            </h2>
            <p className="text-sm text-gray-600">
              {alreadyRedeemed
                ? 'You have already ordered using this Top-10 offer. Each customer can only participate once.'
                : 'Someone else purchased the item before you and all Top-10 spots have been claimed.'}
            </p>
            <Link
              href="/book"
              className="inline-block px-6 py-3 rounded-xl bg-[#4361EE] hover:bg-[#3651d4] text-white text-sm font-bold no-underline"
            >
              Continue Booking
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Carousel Row */}
            <div className="flex items-center justify-center gap-3 sm:gap-6">
              {slots.map((slot) => {
                const { sticker, idx, isCenter, pos } = slot
                return (
                  <div key={`${sticker._id || idx}-${pos || 'single'}`} className="flex items-center gap-3 sm:gap-5">
                    {isCenter && stickers.length > 1 && (
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Previous sticker"
                        className="w-9 h-9 rounded-full bg-white border border-gray-200 shadow-sm hover:bg-gray-50 text-gray-800 flex items-center justify-center text-xl font-bold cursor-pointer shrink-0"
                      >
                        ‹
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (isCenter && sticker._id) {
                          router.push(`/offers/${sticker._id}`)
                        } else {
                          setActiveIndex(idx)
                        }
                      }}
                      title={isCenter ? 'Click to view sticker details' : 'Select sticker'}
                      className={`relative rounded-2xl overflow-hidden bg-white border transition-all duration-300 cursor-pointer p-0 shrink-0 ${
                        isCenter
                          ? 'w-60 h-80 sm:w-72 sm:h-96 border-[#4361EE]/40 shadow-2xl scale-100 z-10'
                          : 'hidden sm:block w-44 h-60 border-gray-200 shadow-md opacity-85 hover:opacity-100'
                      }`}
                    >
                      {sticker.image ? (
                        <Image
                          src={sticker.image}
                          alt={sticker.name || 'Phone Sticker'}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50 text-gray-500 p-4">
                          <span className="text-4xl mb-2">✨</span>
                          <span className="text-xs font-bold text-gray-700 text-center">
                            {sticker.name}
                          </span>
                        </div>
                      )}
                    </button>

                    {isCenter && stickers.length > 1 && (
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Next sticker"
                        className="w-9 h-9 rounded-full bg-white border border-gray-200 shadow-sm hover:bg-gray-50 text-gray-800 flex items-center justify-center text-xl font-bold cursor-pointer shrink-0"
                      >
                        ›
                      </button>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Active Sticker Info & Single Add to Cart Button (No Qty) */}
            {activeSticker && (
              <div className="flex flex-col items-center text-center gap-3 max-w-md mx-auto">
                <div>
                  <h2 className="text-lg font-extrabold text-gray-900">{activeSticker.name}</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {[
                      activeSticker.theme,
                      activeSticker.colour,
                      activeSticker.pattern,
                      activeSticker.measurements?.itemDimensions,
                    ]
                      .filter(Boolean)
                      .join(' • ') || 'Free Phone Sticker (Limit: 1 per order)'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={claiming || isAlreadySelectedInCart || !hasQualifyingCartItem}
                  onClick={handleAddStickerToCart}
                  className={`px-8 py-3 rounded-full text-sm font-bold border-none cursor-pointer transition-all shadow-md ${
                    isAlreadySelectedInCart
                      ? 'bg-emerald-600 text-white cursor-default'
                      : !hasQualifyingCartItem
                        ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                        : 'bg-[#4361EE] hover:bg-[#3651d4] text-white disabled:opacity-60'
                  }`}
                >
                  {claiming
                    ? 'Updating...'
                    : isAlreadySelectedInCart
                      ? 'Selected in Cart ✓'
                      : freeSticker?.stickerId
                        ? 'Switch Sticker (Replaces Current)'
                        : 'Add to Cart'}
                </button>

                {!hasQualifyingCartItem && (
                  <p className="text-xs text-gray-600">
                    Add a{' '}
                    <Link href="/book" className="text-[#4361EE] font-bold hover:underline no-underline">
                      Tempered Glass or Flip Cover
                    </Link>{' '}
                    to your Individual cart first to unlock your free sticker.
                  </p>
                )}

                {freeSticker?.stickerId && (
                  <Link
                    href="/cart"
                    className="text-xs font-bold text-[#4361EE] hover:underline no-underline"
                  >
                    Go to Cart ({freeSticker.name} selected) →
                  </Link>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
