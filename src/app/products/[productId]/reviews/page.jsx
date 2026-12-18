'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '../../../_context/AuthContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

function formatReviewDate(dateStr) {
  if (!dateStr) return ''
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

function getInitials(name) {
  if (!name) return 'U'
  return name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function ProductReviewsContent() {
  const params = useParams()
  const router = useRouter()
  const productId = params?.productId
  const { user, loading: authLoading } = useAuth()

  const [product, setProduct] = useState(null)
  const [ratingBreakdown, setRatingBreakdown] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 })
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Review form state
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [title, setTitle] = useState('')
  const [reviewText, setReviewText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')
  const [hasExistingReview, setHasExistingReview] = useState(false)

  const loadReviews = useCallback(async () => {
    if (!productId) return
    try {
      setLoading(true)
      setError('')
      const res = await fetch(`${BACKEND_URL}/phones/products/${encodeURIComponent(productId)}/reviews`, {
        credentials: 'include',
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Could not load product reviews')
      }
      const data = json.data || {}
      setProduct(data.product || null)
      setRatingBreakdown(data.ratingBreakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 })
      setReviews(Array.isArray(data.reviews) ? data.reviews : [])
    } catch (err) {
      setError(err.message || 'Failed to load reviews')
    } finally {
      setLoading(false)
    }
  }, [productId])

  useEffect(() => {
    const t = setTimeout(loadReviews, 0)
    return () => clearTimeout(t)
  }, [loadReviews])

  // Pre-fill form if the signed-in user already reviewed this product
  useEffect(() => {
    if (!user?._id || reviews.length === 0) return
    const mine = reviews.find((r) => (r.userId?._id || r.userId) === user._id)
    if (!mine) return
    const t = setTimeout(() => {
      setRating(mine.rating || 0)
      setTitle(mine.title || '')
      setReviewText(mine.review || '')
      setHasExistingReview(true)
    }, 0)
    return () => clearTimeout(t)
  }, [user, reviews])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    setSubmitSuccess('')

    if (!rating || rating < 1 || rating > 5) {
      setSubmitError('Please select a star rating between 1 and 5.')
      return
    }

    try {
      setSubmitting(true)
      const res = await fetch(`${BACKEND_URL}/phones/products/${encodeURIComponent(productId)}/reviews`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          title: title.trim(),
          review: reviewText.trim(),
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to submit review')
      }
      setSubmitSuccess(json.message || 'Your review has been saved!')
      setHasExistingReview(true)
      await loadReviews()
    } catch (err) {
      setSubmitError(err.message || 'Could not submit review')
    } finally {
      setSubmitting(false)
    }
  }

  const totalCount = product?.rating?.count ?? reviews.length
  const avgRating = Number(product?.rating?.average ?? 4.8)

  return (
    <div className="min-h-screen bg-[#f8f9fb] py-8 px-4 sm:px-6 font-sans">
      <div className="max-w-[960px] mx-auto space-y-6">
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-700 hover:text-[#4361EE] bg-transparent border-none cursor-pointer p-0"
          >
            <span>←</span>
            <span>Back</span>
          </button>
          <Link
            href="/book"
            className="text-xs font-semibold text-[#4361EE] hover:underline no-underline"
          >
            Browse Products →
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 animate-pulse flex flex-col sm:flex-row gap-6">
              <div className="w-28 h-28 rounded-xl bg-gray-200 shrink-0" />
              <div className="flex-1 space-y-3">
                <div className="h-5 bg-gray-200 rounded w-1/2" />
                <div className="h-4 bg-gray-100 rounded w-1/3" />
                <div className="h-4 bg-gray-100 rounded w-2/3" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-6 animate-pulse space-y-3">
              <div className="h-4 bg-gray-200 rounded w-1/4" />
              <div className="h-20 bg-gray-100 rounded" />
            </div>
          </div>
        ) : error || !product ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
            <p className="text-sm font-bold text-red-600 m-0">{error || 'Product not found'}</p>
            <button
              type="button"
              onClick={() => router.back()}
              className="px-5 py-2.5 rounded-xl bg-[#4361EE] text-white text-xs font-bold border-none cursor-pointer"
            >
              Go Back
            </button>
          </div>
        ) : (
          <>
            {/* Product & Overall Rating Summary Card */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Product Info */}
              <div className="md:col-span-7 flex items-start gap-4">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
                  {product.image ? (
                    <Image
                      src={product.image}
                      alt={product.name}
                      width={112}
                      height={112}
                      className="w-full h-full object-contain p-2"
                      unoptimized
                    />
                  ) : (
                    <span className="text-3xl">🛡️</span>
                  )}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {product.category?.name && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-[#4361EE]">
                        {product.category.name}
                      </span>
                    )}
                    {product.finish && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                        {product.finish}
                      </span>
                    )}
                  </div>
                  <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 m-0 leading-snug">
                    {product.name}
                  </h1>
                  {product.phoneModel?.name && (
                    <p className="text-xs text-gray-500 m-0">
                      For {product.phoneModel.brand ? `${product.phoneModel.brand} ` : ''}
                      {product.phoneModel.name}
                    </p>
                  )}
                  <div className="text-base font-extrabold text-[#4361EE]">
                    ₹{Number(product.price || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Rating Summary & Breakdown */}
              <div className="md:col-span-5 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6 flex items-center gap-5">
                <div className="text-center shrink-0">
                  <div className="text-3xl sm:text-4xl font-black text-gray-900 leading-none">
                    {avgRating.toFixed(1)}
                  </div>
                  <div className="inline-flex items-center gap-0.5 mt-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span
                        key={star}
                        className={`text-sm ${star <= Math.round(avgRating) ? 'text-amber-400' : 'text-gray-300'}`}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] font-semibold text-gray-500 mt-1">
                    {totalCount} {totalCount === 1 ? 'review' : 'reviews'}
                  </div>
                </div>

                <div className="flex-1 space-y-1.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingBreakdown[star] || 0
                    const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0
                    return (
                      <div key={star} className="flex items-center gap-2 text-[11px]">
                        <span className="w-6 font-bold text-gray-600 text-right">{star}★</span>
                        <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-400 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-gray-400 font-medium">{count}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Write / Update Review Card */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 sm:p-8">
              <h2 className="text-base font-extrabold text-gray-900 m-0 mb-1">
                {hasExistingReview ? 'Update Your Review' : 'Write a Review'}
              </h2>
              <p className="text-xs text-gray-500 m-0 mb-4">
                Share your experience with this product to help other customers.
              </p>

              {!authLoading && !user ? (
                <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-gray-700">
                    Sign in to rate and review this product.
                  </span>
                  <Link
                    href={`/login?next=${encodeURIComponent(`/products/${productId}/reviews`)}`}
                    className="px-4 py-2 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs font-bold no-underline text-center shrink-0"
                  >
                    Sign In to Review
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Star Picker */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Your Rating *
                    </label>
                    <div className="inline-flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = star <= (hoverRating || rating)
                        return (
                          <button
                            key={star}
                            type="button"
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => setRating(star)}
                            className={`text-2xl sm:text-3xl bg-transparent border-none cursor-pointer p-0.5 transition-transform hover:scale-110 ${
                              active ? 'text-amber-400' : 'text-gray-300'
                            }`}
                            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                          >
                            ★
                          </button>
                        )
                      })}
                      {rating > 0 && (
                        <span className="ml-2 text-xs font-bold text-gray-600">
                          {rating} / 5
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Review Title (Optional)
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      maxLength={120}
                      placeholder="Summarize your experience (e.g. Crystal clear & bubble-free)"
                      className="w-full h-10 px-3.5 rounded-xl border border-gray-300 text-xs sm:text-sm focus:border-[#4361EE] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Your Review (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      maxLength={2000}
                      placeholder="How was the quality, fit, and installation?"
                      className="w-full p-3.5 rounded-xl border border-gray-300 text-xs sm:text-sm focus:border-[#4361EE] outline-none resize-none"
                    />
                  </div>

                  {submitError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                      {submitError}
                    </div>
                  )}
                  {submitSuccess && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                      {submitSuccess}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs sm:text-sm font-bold border-none cursor-pointer disabled:opacity-60"
                  >
                    {submitting
                      ? 'Saving...'
                      : hasExistingReview
                      ? 'Update Review'
                      : 'Submit Review'}
                  </button>
                </form>
              )}
            </div>

            {/* Customer Reviews List */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-gray-900 m-0">
                  Customer Reviews ({reviews.length})
                </h2>
              </div>

              {reviews.length === 0 ? (
                <div className="py-10 text-center text-xs sm:text-sm text-gray-400">
                  No written reviews yet. Be the first to review this product!
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {reviews.map((rev) => {
                    const reviewerName = rev.userId?.name || 'Verified Customer'
                    return (
                      <div key={rev._id} className="py-4 first:pt-1 last:pb-1 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full bg-blue-50 text-[#4361EE] font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                              {rev.userId?.picture ? (
                                <Image
                                  src={rev.userId.picture}
                                  alt={reviewerName}
                                  width={36}
                                  height={36}
                                  className="w-full h-full object-cover"
                                  unoptimized
                                />
                              ) : (
                                getInitials(reviewerName)
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs sm:text-sm font-bold text-gray-900">
                                  {reviewerName}
                                </span>
                                {rev.isVerifiedPurchase && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    ✓ Verified Purchase
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="inline-flex items-center gap-0.5 text-xs">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <span
                                      key={s}
                                      className={s <= rev.rating ? 'text-amber-400' : 'text-gray-300'}
                                    >
                                      ★
                                    </span>
                                  ))}
                                </span>
                                <span className="text-[11px] text-gray-400">
                                  {formatReviewDate(rev.createdAt)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {rev.title && (
                          <h3 className="text-xs sm:text-sm font-bold text-gray-900 m-0">
                            {rev.title}
                          </h3>
                        )}
                        {rev.review && (
                          <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed whitespace-pre-line">
                            {rev.review}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function ProductReviewsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center">
          <div className="w-9 h-9 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
        </div>
      }
    >
      <ProductReviewsContent />
    </Suspense>
  )
}
