'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'motion/react'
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
  const [slideDirection, setSlideDirection] = useState(1) // 1 = next (slide from right), -1 = prev (slide from left)
  const touchStartXRef = useRef(null)
  const pointerStartXRef = useRef(null)
  const didDragRef = useRef(false)
  const wheelLockRef = useRef(0)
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

  const handlePrev = useCallback(() => {
    if (stickers.length <= 1) return
    setSlideDirection(-1)
    setActiveIndex((prev) => (prev - 1 + stickers.length) % stickers.length)
  }, [stickers.length])

  const handleNext = useCallback(() => {
    if (stickers.length <= 1) return
    setSlideDirection(1)
    setActiveIndex((prev) => (prev + 1) % stickers.length)
  }, [stickers.length])

  const handleSelectIndex = (targetIdx) => {
    if (targetIdx === activeIndex || stickers.length <= 1) return
    setSlideDirection(targetIdx > activeIndex ? 1 : -1)
    setActiveIndex(targetIdx)
  }

  useEffect(() => {
    if (!isOfferOn || stickers.length <= 1) return
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') handlePrev()
      if (e.key === 'ArrowRight') handleNext()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOfferOn, stickers.length, handlePrev, handleNext])

  const activeSticker = stickers[activeIndex] || null
  const isAlreadySelectedInCart = Boolean(
    freeSticker?.stickerId &&
      activeSticker?._id &&
      String(freeSticker.stickerId) === String(activeSticker._id)
  )

  const handleAddStickerToCart = async () => {
    if (!activeSticker) return
    if (user && !hasQualifyingCartItem) {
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
      if (err?.requiresAuth) return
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
            {/* Carousel Row with Touch Swipe, Pointer Drag, Trackpad Wheel & Smooth Slide Animation */}
            <div
              className="flex items-center justify-center gap-3 sm:gap-6 select-none touch-pan-y"
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches?.[0]?.clientX ?? null
              }}
              onTouchEnd={(e) => {
                const startX = touchStartXRef.current
                const endX = e.changedTouches?.[0]?.clientX ?? null
                touchStartXRef.current = null
                if (startX === null || endX === null) return
                const deltaX = endX - startX
                if (deltaX > 30) handlePrev()
                else if (deltaX < -30) handleNext()
              }}
              onPointerDown={(e) => {
                if (e.pointerType === 'touch') return
                pointerStartXRef.current = e.clientX
              }}
              onPointerUp={(e) => {
                if (e.pointerType === 'touch') return
                const startX = pointerStartXRef.current
                pointerStartXRef.current = null
                if (startX === null) return
                const deltaX = e.clientX - startX
                if (deltaX > 35) {
                  didDragRef.current = true
                  handlePrev()
                  setTimeout(() => {
                    didDragRef.current = false
                  }, 100)
                } else if (deltaX < -35) {
                  didDragRef.current = true
                  handleNext()
                  setTimeout(() => {
                    didDragRef.current = false
                  }, 100)
                }
              }}
              onWheel={(e) => {
                if (stickers.length <= 1) return
                if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 25) return
                const now = Date.now()
                if (now - wheelLockRef.current < 350) return
                wheelLockRef.current = now
                if (e.deltaX > 0) handleNext()
                else handlePrev()
              }}
            >
              {slots.map((slot) => {
                const { sticker, idx, isCenter, pos } = slot
                return (
                  <div key={pos || 'single'} className="flex items-center gap-3 sm:gap-5">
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

                    {isCenter ? (
                      <div className="relative w-60 h-80 sm:w-72 sm:h-96 overflow-hidden rounded-2xl border border-[#4361EE]/40 shadow-2xl bg-white shrink-0">
                        <AnimatePresence mode="popLayout" initial={false} custom={slideDirection}>
                          <motion.button
                            key={sticker._id || idx}
                            type="button"
                            custom={slideDirection}
                            initial={{ x: slideDirection * 180, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: slideDirection * -180, opacity: 0 }}
                            transition={{ duration: 0.28, ease: 'easeOut' }}
                            drag={stickers.length > 1 ? 'x' : false}
                            dragConstraints={{ left: 0, right: 0 }}
                            dragElastic={0.3}
                            onDragStart={() => {
                              didDragRef.current = false
                            }}
                            onDrag={(_, info) => {
                              if (Math.abs(info.offset.x) > 8) {
                                didDragRef.current = true
                              }
                            }}
                            onDragEnd={(_, info) => {
                              if (info.offset.x > 30 || info.velocity.x > 300) {
                                didDragRef.current = true
                                handlePrev()
                              } else if (info.offset.x < -30 || info.velocity.x < -300) {
                                didDragRef.current = true
                                handleNext()
                              }
                              setTimeout(() => {
                                didDragRef.current = false
                              }, 100)
                            }}
                            onClick={() => {
                              if (didDragRef.current) return
                              if (sticker._id) {
                                router.push(`/offers/${sticker._id}`)
                              }
                            }}
                            title="Click to view sticker details or swipe to slide"
                            className="absolute inset-0 w-full h-full bg-white border-none cursor-pointer p-0"
                          >
                            {sticker.image ? (
                              <Image
                                src={sticker.image}
                                alt={sticker.name || 'Phone Sticker'}
                                fill
                                unoptimized
                                className="object-cover pointer-events-none"
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50 text-gray-500 p-4">
                                <span className="text-4xl mb-2">✨</span>
                                <span className="text-xs font-bold text-gray-700 text-center">
                                  {sticker.name}
                                </span>
                              </div>
                            )}
                          </motion.button>
                        </AnimatePresence>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSelectIndex(idx)}
                        title="Select sticker"
                        className="relative hidden sm:block w-44 h-60 rounded-2xl overflow-hidden bg-white border border-gray-200 shadow-md opacity-85 hover:opacity-100 transition-all duration-300 cursor-pointer p-0 shrink-0"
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
                    )}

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

            {/* Slide Indicator Dots */}
            {stickers.length > 1 && (
              <div className="flex items-center justify-center gap-2">
                {stickers.map((st, idx) => (
                  <button
                    key={st._id || idx}
                    type="button"
                    onClick={() => handleSelectIndex(idx)}
                    aria-label={`Slide to sticker ${idx + 1}`}
                    className={`h-2 rounded-full border-none cursor-pointer transition-all ${
                      idx === activeIndex
                        ? 'w-6 bg-[#4361EE]'
                        : 'w-2 bg-gray-300 hover:bg-gray-400'
                    }`}
                  />
                ))}
              </div>
            )}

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
