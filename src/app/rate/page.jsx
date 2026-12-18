'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '../_context/AuthContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

function RateOrderContent() {
  const searchParams = useSearchParams()
  const orderNumberParam = searchParams?.get('orderNumber') || searchParams?.get('bookingId') || ''
  const { user, loading: authLoading } = useAuth()

  const [orderInfo, setOrderInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [technicianRating, setTechnicianRating] = useState(0)
  const [hoverTechRating, setHoverTechRating] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const loadOrderRating = useCallback(async () => {
    if (!user || !orderNumberParam) return
    try {
      setLoading(true)
      setError('')
      const res = await fetch(
        `${BACKEND_URL}/orders/${encodeURIComponent(orderNumberParam)}/rating`,
        {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Order not found')
      }
      setOrderInfo(json.data)
      if (json.data?.existingRating) {
        setRating(json.data.existingRating.rating || 0)
        setTechnicianRating(json.data.existingRating.technicianRating || 0)
        setFeedback(json.data.existingRating.feedback || '')
        setSubmitted(true)
      }
    } catch (err) {
      setError(err.message || 'Could not load order details')
    } finally {
      setLoading(false)
    }
  }, [user, orderNumberParam])

  useEffect(() => {
    if (!authLoading && user && orderNumberParam) {
      const t = setTimeout(loadOrderRating, 0)
      return () => clearTimeout(t)
    }
    if (!authLoading && (!user || !orderNumberParam)) {
      const t = setTimeout(() => setLoading(false), 0)
      return () => clearTimeout(t)
    }
  }, [authLoading, user, orderNumberParam, loadOrderRating])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!rating) {
      setError('Please select a star rating between 1 and 5.')
      return
    }
    try {
      setSubmitting(true)
      setError('')
      const res = await fetch(
        `${BACKEND_URL}/orders/${encodeURIComponent(orderNumberParam)}/rating`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rating,
            feedback,
            ...(orderInfo?.isCompleted && orderInfo?.technician && technicianRating > 0
              ? { technicianRating }
              : {}),
          }),
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Could not submit rating')
      }
      setSubmitted(true)
    } catch (err) {
      setError(err.message || 'Failed to submit rating')
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#f8f9fb]">
        <div className="w-9 h-9 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    const redirectUrl = `/rate${orderNumberParam ? `?orderNumber=${encodeURIComponent(orderNumberParam)}` : ''}`
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 bg-[#f8f9fb] font-sans">
        <div className="max-w-md w-full bg-white rounded-3xl border border-gray-200 p-8 text-center shadow-sm space-y-4">
          <div className="text-3xl">⭐</div>
          <h1 className="text-xl font-extrabold text-gray-900 m-0">Rate Your Installation</h1>
          <p className="text-sm text-gray-500 m-0">
            Please sign in to submit your rating and feedback for your ScreenCare order.
          </p>
          <Link
            href={`/login?redirect=${encodeURIComponent(redirectUrl)}`}
            className="inline-block w-full py-3 px-6 rounded-xl bg-[#4361EE] text-white text-sm font-bold no-underline"
          >
            Sign In to Rate →
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f8f9fb] py-12 px-4 font-sans">
      <div className="max-w-[540px] mx-auto bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1.5">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 px-3 py-1 rounded-full">
            Installation Feedback
          </span>
          <h1 className="text-2xl font-extrabold text-gray-900 m-0">
            Rate Your Experience
          </h1>
          {orderNumberParam && (
            <p className="text-xs text-gray-500 m-0">
              Order <span className="font-mono font-bold text-gray-800">#{orderNumberParam}</span>
            </p>
          )}
        </div>

        {!orderNumberParam ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 text-center font-semibold">
            No order number provided. Open the rating link from your WhatsApp delivery message or Track Order page.
          </div>
        ) : error && !orderInfo ? (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 text-center font-semibold">
            {error}
          </div>
        ) : (
          <>
            {orderInfo?.items?.length > 0 && (
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 space-y-1.5 text-xs">
                <span className="text-[10px] font-bold uppercase text-gray-400 block">
                  Items Installed
                </span>
                {orderInfo.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between font-semibold text-gray-800">
                    <span>{it.productNameSnapshot} × {it.quantity}</span>
                    <span>₹{Number(it.totalPrice).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                {error}
              </div>
            )}

            {submitted ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3">
                <div className="text-3xl">✓</div>
                <h2 className="text-lg font-extrabold text-emerald-900 m-0">
                  Thank You for Your Rating!
                </h2>
                <div className="flex justify-center gap-1 text-2xl text-amber-400">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <span key={s} className={s <= rating ? 'text-amber-400' : 'text-gray-300'}>
                      ★
                    </span>
                  ))}
                </div>
                {technicianRating > 0 && orderInfo?.technician?.name && (
                  <div className="text-xs text-emerald-900 font-semibold">
                    Technician ({orderInfo.technician.name}):{' '}
                    <span className="text-amber-500">
                      {'★'.repeat(technicianRating)}
                      {'☆'.repeat(5 - technicianRating)}
                    </span>
                  </div>
                )}
                {feedback && (
                  <p className="text-xs text-emerald-800 italic m-0">&ldquo;{feedback}&rdquo;</p>
                )}
                <div className="pt-2 flex justify-center gap-3">
                  <Link
                    href={`/track?bookingId=${encodeURIComponent(orderNumberParam)}`}
                    className="px-4 py-2 rounded-xl bg-white border border-gray-200 text-xs font-bold text-gray-700 no-underline"
                  >
                    View Order
                  </Link>
                  <Link
                    href="/"
                    className="px-4 py-2 rounded-xl bg-[#4361EE] text-white text-xs font-bold no-underline"
                  >
                    Back to Home
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex items-center justify-center gap-3 py-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="bg-transparent border-none cursor-pointer p-0 text-4xl transition-transform hover:scale-110"
                    >
                      <span
                        className={
                          star <= (hoverRating || rating) ? 'text-amber-400' : 'text-gray-300'
                        }
                      >
                        ★
                      </span>
                    </button>
                  ))}
                </div>

                {orderInfo?.technician && (
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 text-center space-y-2">
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <p className="text-xs font-bold text-gray-800 m-0">
                        Rate Technician: {orderInfo.technician.name}
                      </p>
                      {(orderInfo.technician.rating?.count || 0) === 0 ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                          No rating
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          ★ {Number(orderInfo.technician.rating.average).toFixed(1)} ({orderInfo.technician.rating.count})
                        </span>
                      )}
                    </div>
                    {orderInfo.isCompleted ? (
                      <div className="flex items-center justify-center gap-2.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onMouseEnter={() => setHoverTechRating(star)}
                            onMouseLeave={() => setHoverTechRating(0)}
                            onClick={() => setTechnicianRating(star)}
                            aria-label={`Rate technician ${star} stars`}
                            className="bg-transparent border-none cursor-pointer p-0 text-3xl transition-transform hover:scale-110"
                          >
                            <span
                              className={
                                star <= (hoverTechRating || technicianRating)
                                  ? 'text-amber-400'
                                  : 'text-gray-300'
                              }
                            >
                              ★
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-gray-500 m-0">
                        Technician rating will be available after the order is completed.
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Share your feedback (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="How was the technician's arrival, fitting quality, and product?"
                    className="w-full p-3.5 rounded-2xl border border-gray-200 text-sm resize-none outline-none focus:border-[#4361EE]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-2xl bg-[#4361EE] hover:bg-[#3451de] text-white font-extrabold text-sm border-none cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Rating'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default function RatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center bg-[#f8f9fb]">
          <div className="w-9 h-9 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
        </div>
      }
    >
      <RateOrderContent />
    </Suspense>
  )
}
