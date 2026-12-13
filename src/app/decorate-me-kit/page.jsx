'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useCart } from '../_context/CartContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

const FINISH_FILTERS = [
  { key: 'all', label: 'All Finishes' },
  { key: 'carbon', label: 'Carbon' },
  { key: 'metallic', label: 'Metallic' },
  { key: 'matte', label: 'Matte' },
  { key: 'glossy', label: 'Glossy' },
]

export default function DecorateMeKitPage() {
  const { addToCart, itemCount, subtotal } = useCart()
  const [kits, setKits] = useState([])
  const [loading, setLoading] = useState(true)
  const [finish, setFinish] = useState('all')
  const [search, setSearch] = useState('')
  const [quantities, setQuantities] = useState({})
  const [addingId, setAddingId] = useState(null)
  const [addedMap, setAddedMap] = useState({})
  const [toastMsg, setToastMsg] = useState('')

  const fetchKits = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (finish !== 'all') params.set('finish', finish)
      if (search.trim()) params.set('search', search.trim())
      const res = await fetch(`${BACKEND_URL}/decorate-kits?${params.toString()}`, {
        method: 'GET',
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      setKits(Array.isArray(json.data) ? json.data : [])
    } catch {
      setKits([])
    } finally {
      setLoading(false)
    }
  }, [finish, search])

  useEffect(() => {
    const t = setTimeout(fetchKits, 150)
    return () => clearTimeout(t)
  }, [fetchKits])

  const getQty = (id) => quantities[id] || 1

  const adjustQty = (id, delta, maxStock) => {
    const current = getQty(id)
    const nextVal = Math.max(1, current + delta)
    if (typeof maxStock === 'number' && maxStock > 0 && nextVal > maxStock) {
      setToastMsg(`Only ${maxStock} unit(s) available in stock`)
      setTimeout(() => setToastMsg(''), 3000)
      return
    }
    setQuantities((prev) => ({ ...prev, [id]: nextVal }))
  }

  const handleAdd = async (kit) => {
    const productId = kit.productId || kit._id
    const qty = getQty(kit._id)
    try {
      setAddingId(kit._id)
      await addToCart(productId, qty)
      setAddedMap((prev) => ({ ...prev, [kit._id]: true }))
      setTimeout(() => setAddedMap((prev) => ({ ...prev, [kit._id]: false })), 2200)
    } catch (err) {
      if (err?.requiresAuth) return
      setToastMsg(err.message || 'Could not add kit to cart')
      setTimeout(() => setToastMsg(''), 3000)
    } finally {
      setAddingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-24 font-sans">
      {toastMsg && (
        <div
          role="alert"
          className="fixed top-20 right-4 z-50 bg-red-600 text-white px-4 py-3 rounded-2xl shadow-lg text-xs font-bold"
        >
          ⚠️ {toastMsg}
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 px-3 py-1 rounded-full mb-2">
              Phone Decoration Kit
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 m-0">
              Custom Skins, Camera Rings &amp; Wraps
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 mb-0">
              Precision-cut 3M wraps and lens guards installed bubble-free at your doorstep.
            </p>
          </div>
          <Link
            href="/book?step=1&category=decorate-me-kit"
            className="px-5 py-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs sm:text-sm font-bold no-underline self-start sm:self-auto"
          >
            Select Your Phone Model →
          </Link>
        </div>
      </div>

      <div className="max-w-[1140px] mx-auto px-6 pt-6 space-y-6">
        {/* Search & Finish Filters */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search kit name, theme, or SKU..."
            className="flex-1 h-10 px-3.5 rounded-xl border border-gray-300 text-xs sm:text-sm outline-none focus:border-[#4361EE]"
          />
          <div className="flex flex-wrap gap-1.5">
            {FINISH_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFinish(f.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border-none cursor-pointer transition-colors ${
                  finish === f.key
                    ? 'bg-[#4361EE] text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Kits Grid */}
        {loading ? (
          <div className="py-16 text-center text-sm text-gray-400">Loading Phone Decoration Kits...</div>
        ) : kits.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-3">
            <p className="text-sm text-gray-600 m-0">
              No decoration kits found yet for this filter. Pick a phone model to generate &amp; view compatible kits!
            </p>
            <Link
              href="/book?step=1&category=decorate-me-kit"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#4361EE] text-white text-xs font-bold no-underline"
            >
              Choose Phone Model →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {kits.map((kit) => {
              const phoneLabel = kit.phoneModelId
                ? `${kit.phoneModelId.brandId?.name || ''} ${kit.phoneModelId.name || ''}`.trim()
                : 'Universal Fit'
              const avail = kit.stock?.availableQuantity ?? 12

              return (
                <div
                  key={kit._id}
                  className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 shadow-2xs flex flex-col justify-between gap-4"
                >
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <div className="relative w-24 h-24 rounded-2xl bg-gray-50 border border-gray-200 overflow-hidden">
                        <Image
                          src={kit.image || '/carousal3.webp'}
                          alt={kit.name}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <Link
                        href={`/products/${kit._id}/reviews`}
                        onClick={(e) => e.stopPropagation()}
                        className="group flex flex-col items-center text-center mt-0.5 no-underline rounded-lg px-2 py-0.5 hover:bg-blue-50/70 transition-colors"
                        title="View and write product reviews"
                      >
                        <div className="inline-flex items-center gap-0.5 leading-none">
                          {[1, 2, 3, 4, 5].map((star) => {
                            const avg = Number(kit.rating?.average ?? 4.8)
                            return (
                              <span
                                key={star}
                                className={`text-lg ${star <= Math.round(avg) ? 'text-amber-400' : 'text-gray-300'}`}
                              >
                                ★
                              </span>
                            )
                          })}
                        </div>
                        <span className="text-xs font-bold text-gray-800 group-hover:text-[#4361EE] mt-0.5 transition-colors">
                          {Number(kit.rating?.average ?? 4.8).toFixed(1)}{' '}
                          <span className="text-gray-400 group-hover:text-[#4361EE] font-medium">
                            ({kit.rating?.count ?? 0}) · Reviews
                          </span>
                        </span>
                      </Link>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-[#4361EE]">
                          {kit.finish}
                        </span>
                        <span className="text-[10px] font-mono text-gray-500">{kit.sku}</span>
                      </div>
                      <h2 className="text-base font-extrabold text-gray-900 m-0">{kit.name}</h2>
                      <p className="text-xs text-gray-500 m-0">{phoneLabel}</p>
                      <p className="text-xs text-gray-600 line-clamp-2 m-0">{kit.description}</p>
                    </div>
                  </div>

                  {Array.isArray(kit.kitItems) && kit.kitItems.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {kit.kitItems.map((item, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] font-semibold bg-slate-50 border border-slate-200 text-gray-700 px-2.5 py-1 rounded-lg"
                        >
                          ✓ {item}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <span className="text-xl font-black text-gray-900">₹{kit.price}</span>
                      <span className="block text-[11px] text-gray-400">Free doorstep application</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center border border-gray-200 rounded-xl bg-gray-50">
                        <button
                          type="button"
                          onClick={() => adjustQty(kit._id, -1, avail)}
                          className="w-8 h-9 font-bold text-gray-700 bg-transparent border-none cursor-pointer"
                        >
                          −
                        </button>
                        <span className="px-2.5 text-xs font-extrabold text-gray-900">{getQty(kit._id)}</span>
                        <button
                          type="button"
                          onClick={() => adjustQty(kit._id, 1, avail)}
                          className="w-8 h-9 font-bold text-gray-700 bg-transparent border-none cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={addingId === kit._id || avail <= 0}
                        onClick={() => handleAdd(kit)}
                        className="px-4 py-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs font-bold border-none cursor-pointer disabled:opacity-50"
                      >
                        {addingId === kit._id
                          ? 'Adding...'
                          : addedMap[kit._id]
                          ? '✓ Added'
                          : '+ Add to Cart'}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Bottom Cart Ready Bar */}
      {itemCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200 py-3 px-6">
          <div className="max-w-[1140px] mx-auto flex items-center justify-between gap-4">
            <div className="text-sm font-extrabold text-gray-900">
              {itemCount} item{itemCount > 1 ? 's' : ''} in cart ·{' '}
              <span className="text-[#4361EE]">₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <Link
              href="/cart"
              className="px-6 py-2.5 rounded-xl bg-[#4361EE] text-white text-sm font-bold no-underline"
            >
              Go to Cart &amp; Checkout →
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
