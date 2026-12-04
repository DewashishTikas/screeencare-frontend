'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { useCart } from '../../_context/CartContext'
import { useAuth } from '../../_context/AuthContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

function OfferStickerDetailContent() {
  const params = useParams()
  const router = useRouter()
  const stickerId = params?.stickerId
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

  const [sticker, setSticker] = useState(null)
  const [similarStickers, setSimilarStickers] = useState([])
  const [offerInfo, setOfferInfo] = useState(null)
  const [isOfferOn, setIsOfferOn] = useState(true)
  const [alreadyRedeemed, setAlreadyRedeemed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showMoreDetails, setShowMoreDetails] = useState(false)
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
    if (!stickerId) return
    let active = true
    const fetchDetail = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/offers/stickers/${stickerId}`, {
          credentials: 'include',
          cache: 'no-store',
        })
        const json = await res.json().catch(() => ({}))
        if (!active) return
        if (!res.ok || !json?.isOfferOn || !json?.data) {
          setIsOfferOn(false)
          setAlreadyRedeemed(Boolean(json?.alreadyRedeemed))
          setSticker(null)
          showToast(
            json?.message ||
              'Someone else purchased the item before you! The Top-10 free sticker offer has ended.',
            'error'
          )
          return
        }
        setIsOfferOn(true)
        setOfferInfo(json.offer || null)
        setSticker(json.data)
        setSimilarStickers(Array.isArray(json.similarStickers) ? json.similarStickers : [])
      } catch {
        if (!active) return
        setIsOfferOn(false)
        setSticker(null)
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchDetail()
    return () => {
      active = false
    }
  }, [stickerId, showToast])

  const isAlreadyInCart = Boolean(
    freeSticker?.stickerId &&
      sticker?._id &&
      String(freeSticker.stickerId) === String(sticker._id)
  )

  const handleAddToCart = async () => {
    if (!sticker) return
    if (!user) {
      router.push(`/login?redirect=/offers/${sticker._id}`)
      return
    }
    if (!hasQualifyingCartItem) {
      showToast('Please add a Tempered Glass or Flip Cover to your Individual cart first.', 'error')
      return
    }
    try {
      setClaiming(true)
      const res = await claimFreeSticker(sticker._id, 'consumer')
      showToast(
        res?.switched
          ? `Switched to ${sticker.name}! Your previous sticker was replaced.`
          : `${sticker.name} added to your cart (Free for Offer)!`,
        'success'
      )
    } catch (err) {
      if (err?.offerCancelled) {
        setIsOfferOn(false)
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

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-20 font-sans">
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

      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-6">
        <div className="mb-6">
          <Link
            href="/offers"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-gray-900 no-underline"
          >
            <span>←</span>
            <span>Back</span>
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-10 h-10 rounded-full border-4 border-[#4361EE] border-t-transparent animate-spin" />
          </div>
        ) : !isOfferOn || !sticker ? (
          <div className="max-w-md mx-auto bg-white rounded-3xl border border-gray-200 p-8 text-center shadow-sm space-y-4">
            <div className="text-4xl">{alreadyRedeemed ? '🎁' : '😔'}</div>
            <h1 className="text-lg font-extrabold text-gray-900">
              {alreadyRedeemed ? 'Offer Already Claimed' : 'Offer Ended'}
            </h1>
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
          <div className="space-y-12">
            <div className="bg-white rounded-3xl border border-gray-200 shadow-xs p-6 sm:p-10">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
                {/* Left Column: Sticker Image + Product Details */}
                <div className="md:col-span-6 md:border-r md:border-gray-200 md:pr-8 space-y-6">
                  <div className="relative w-full max-w-sm mx-auto aspect-square rounded-2xl overflow-hidden bg-gray-50 border border-gray-200 shadow-md">
                    {sticker.image ? (
                      <Image
                        src={sticker.image}
                        alt={sticker.name || 'Phone Sticker'}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                        <span className="text-5xl mb-2">✨</span>
                        <span className="text-sm font-semibold text-gray-600">{sticker.name}</span>
                      </div>
                    )}
                  </div>

                  {/* Product Details */}
                  <div className="space-y-2.5 pt-2">
                    <h2 className="text-base font-extrabold text-gray-900">Product Details</h2>
                    <div className="text-xs sm:text-sm text-gray-600 space-y-1">
                      <p className="font-bold text-gray-800">Box Contents</p>
                      <p>
                        {sticker.name} × {sticker.no_of_sticker || 1}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowMoreDetails((v) => !v)}
                      className="text-xs font-bold text-emerald-700 hover:underline bg-transparent border-none cursor-pointer p-0 inline-flex items-center gap-1"
                    >
                      <span>{showMoreDetails ? 'Hide Details ▲' : 'View More Details ▼'}</span>
                    </button>

                    {showMoreDetails && (
                      <div className="mt-3 rounded-xl bg-gray-50 border border-gray-200 p-4 text-xs space-y-2">
                        {sticker.colour && (
                          <div className="flex justify-between gap-4">
                            <span className="text-gray-500 font-semibold">Colour</span>
                            <span className="text-gray-900 font-medium">{sticker.colour}</span>
                          </div>
                        )}
                        {sticker.theme && (
                          <div className="flex justify-between gap-4">
                            <span className="text-gray-500 font-semibold">Theme</span>
                            <span className="text-gray-900 font-medium">{sticker.theme}</span>
                          </div>
                        )}
                        {sticker.pattern && (
                          <div className="flex justify-between gap-4">
                            <span className="text-gray-500 font-semibold">Pattern</span>
                            <span className="text-gray-900 font-medium">{sticker.pattern}</span>
                          </div>
                        )}
                        {sticker.no_of_sticker && (
                          <div className="flex justify-between gap-4">
                            <span className="text-gray-500 font-semibold">No. of Stickers</span>
                            <span className="text-gray-900 font-medium">{sticker.no_of_sticker}</span>
                          </div>
                        )}
                        {sticker.measurements?.itemDimensions && (
                          <div className="flex justify-between gap-4">
                            <span className="text-gray-500 font-semibold">Item Dimensions</span>
                            <span className="text-gray-900 font-medium">
                              {sticker.measurements.itemDimensions}
                            </span>
                          </div>
                        )}
                        {sticker.measurements?.unitCount && (
                          <div className="flex justify-between gap-4">
                            <span className="text-gray-500 font-semibold">Unit Count</span>
                            <span className="text-gray-900 font-medium">
                              {sticker.measurements.unitCount}
                            </span>
                          </div>
                        )}
                        {sticker.measurements?.numberOfItems && (
                          <div className="flex justify-between gap-4">
                            <span className="text-gray-500 font-semibold">Number of Items</span>
                            <span className="text-gray-900 font-medium">
                              {sticker.measurements.numberOfItems}
                            </span>
                          </div>
                        )}
                        {Array.isArray(sticker.features) && sticker.features.length > 0 && (
                          <div className="pt-1 border-t border-gray-200">
                            <span className="text-gray-500 font-semibold block mb-1">Features</span>
                            <ul className="list-disc pl-4 space-y-0.5 text-gray-800">
                              {sticker.features.map((f, i) => (
                                <li key={i}>{f}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Title, Free for Offer, Add to Cart, Why Shop */}
                <div className="md:col-span-6 space-y-6">
                  <div>
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full mb-2.5">
                      Free for Top-10 Offer
                    </span>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-[#2563EB] leading-snug">
                      {sticker.name}
                    </h1>
                    <p className="text-xs sm:text-sm text-gray-500 mt-1">
                      {[
                        sticker.theme,
                        sticker.colour,
                        sticker.no_of_sticker ? `${sticker.no_of_sticker} pcs` : null,
                      ]
                        .filter(Boolean)
                        .join(', ') || '1 Free Phone Sticker Pack'}
                    </p>
                  </div>

                  {/* Price + Offer Free Callout + Add to Cart */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-200">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl font-extrabold text-emerald-600">FREE</span>
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          It is free for offer
                        </span>
                      </div>
                      {Number(sticker.originalPrice) > 0 && (
                        <p className="text-xs text-gray-500">
                          MRP <span className="line-through">₹{sticker.originalPrice}</span>{' '}
                          <span className="text-emerald-700 font-bold">100% OFF</span>
                        </p>
                      )}
                      {offerInfo && (
                        <p className="text-[11px] text-gray-500">
                          {offerInfo.remainingSlots} of {offerInfo.maxRedemptions} offer spots remaining
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={claiming || isAlreadyInCart || !hasQualifyingCartItem}
                        onClick={handleAddToCart}
                        className={`px-8 py-3 rounded-full text-sm font-bold border-none cursor-pointer transition-all shadow-sm shrink-0 ${
                          isAlreadyInCart
                            ? 'bg-emerald-600 text-white cursor-default'
                            : !hasQualifyingCartItem
                              ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                              : 'bg-[#2563EB] hover:bg-[#1d4ed8] text-white disabled:opacity-60'
                        }`}
                      >
                        {claiming
                          ? 'Updating...'
                          : isAlreadyInCart
                            ? 'Selected in Cart ✓'
                            : freeSticker?.stickerId
                              ? 'Switch Sticker (Replaces Current)'
                              : 'Add to Cart'}
                      </button>
                      {!hasQualifyingCartItem && (
                        <span className="text-[11px] text-gray-500">
                          Requires{' '}
                          <Link href="/book" className="text-[#4361EE] font-bold hover:underline no-underline">
                            Tempered Glass / Flip Cover
                          </Link>{' '}
                          in Individual cart
                        </span>
                      )}
                    </div>
                  </div>


                </div>
              </div>
            </div>

            {/* Similar Stickers */}
            {similarStickers.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-lg font-extrabold text-gray-900">Similar Stickers</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {similarStickers.map((sim, idx) => (
                    <Link
                      key={sim._id || idx}
                      href={`/offers/${sim._id}`}
                      className="bg-white rounded-2xl border border-gray-200 p-3 hover:border-[#4361EE] transition-colors no-underline block"
                    >
                      <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-50 mb-2.5">
                        {sim.image ? (
                          <Image
                            src={sim.image}
                            alt={sim.name || 'Sticker'}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-2xl">
                            ✨
                          </div>
                        )}
                      </div>
                      <p className="text-xs font-bold text-gray-900 truncate">{sim.name}</p>
                      <p className="text-[11px] font-bold text-emerald-600 mt-0.5">
                        FREE with Offer
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function OfferStickerDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-4 border-[#4361EE] border-t-transparent animate-spin" />
        </div>
      }
    >
      <OfferStickerDetailContent />
    </Suspense>
  )
}
