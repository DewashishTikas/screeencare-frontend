'use client'

import { Suspense, use, useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '../../_context/AuthContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

const FLOW_STEPS = [
  { key: 'assigned', title: 'Assigned', desc: 'Order assigned to you' },
  { key: 'picked_up', title: 'Picked Up', desc: 'Stock picked up from hub' },
  { key: 'out_for_delivery', title: 'Out for Delivery', desc: 'On the way / installing' },
  { key: 'delivered', title: 'Completed', desc: 'Installation & delivery done' },
]

function getStepIndex(deliveryStatus, orderStatus) {
  if (deliveryStatus === 'delivered' || orderStatus === 'delivered') return 3
  if (deliveryStatus === 'out_for_delivery') return 2
  if (deliveryStatus === 'picked_up') return 1
  return 0
}

function TechnicianJobDetailsContent({ params }) {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const unwrappedParams = use(params)
  const jobId = unwrappedParams?.id || ''

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState('')
  const [notes, setNotes] = useState('')
  const [cancelReason, setCancelReason] = useState('')
  const [showCancelBox, setShowCancelBox] = useState(false)
  const [deliveryOtp, setDeliveryOtp] = useState('')
  const [resendingOtp, setResendingOtp] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [otpMessage, setOtpMessage] = useState('')

  useEffect(() => {
    if (resendCooldown <= 0) return
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [resendCooldown])

  const [checklist, setChecklist] = useState([
    { id: 1, text: 'Verified phone model & protector SKU', checked: false },
    { id: 2, text: 'Inspected screen for pre-existing scratches', checked: false },
    { id: 3, text: 'Installed protector cleanly (no dust / bubbles)', checked: false },
    { id: 4, text: 'Customer verified fit & payment settled', checked: false },
  ])

  const isAuthorized = Boolean(user && (user.role === 'technician' || user.role === 'admin'))

  const loadOrder = useCallback(async () => {
    if (!isAuthorized || !jobId) return
    try {
      setLoading(true)
      setError('')
      const res = await fetch(`${BACKEND_URL}/delivery/my-orders?limit=100`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load job details')
      }
      const found = (json.data || []).find(
        (o) => o._id === jobId || o.orderNumber === jobId
      )
      if (!found) {
        throw new Error('Assigned job not found')
      }
      setOrder(found)
    } catch (err) {
      setError(err.message || 'Could not load job')
    } finally {
      setLoading(false)
    }
  }, [isAuthorized, jobId])

  useEffect(() => {
    if (!authLoading && isAuthorized) {
      const t = setTimeout(loadOrder, 0)
      return () => clearTimeout(t)
    }
    if (!authLoading && !isAuthorized) {
      const t = setTimeout(() => setLoading(false), 0)
      return () => clearTimeout(t)
    }
  }, [authLoading, isAuthorized, loadOrder])

  const handleResendCustomerOtp = async () => {
    if (!order?._id) return
    setResendingOtp(true)
    setError('')
    setOtpMessage('')
    try {
      const res = await fetch(`${BACKEND_URL}/delivery/orders/${order._id}/resend-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to resend delivery OTP')
      }
      setResendCooldown(120)
      setOtpMessage('Delivery OTP resent to customer email.')
    } catch (err) {
      setError(err.message || 'Could not resend OTP')
    } finally {
      setResendingOtp(false)
    }
  }

  const runAction = async (endpoint, body = {}) => {
    if (!order?._id) return
    const prevOrder = order
    const prevShowCancelBox = showCancelBox
    const nowIso = new Date().toISOString()

    // Optimistic update (no reload)
    const statusPatch =
      endpoint === 'pickup'
        ? {
            deliveryStatus: 'picked_up',
            delivery: { ...(order.delivery || {}), pickupTime: nowIso },
          }
        : endpoint === 'out-for-delivery'
          ? {
              deliveryStatus: 'out_for_delivery',
              delivery: { ...(order.delivery || {}), outForDeliveryTime: nowIso },
            }
          : endpoint === 'complete'
            ? {
                deliveryStatus: 'delivered',
                orderStatus: 'delivered',
                paymentStatus: order.paymentStatus === 'pending' ? 'paid' : order.paymentStatus,
                delivery: { ...(order.delivery || {}), deliveryTime: nowIso },
              }
            : endpoint === 'cancel'
              ? {
                  deliveryStatus: 'cancelled',
                  orderStatus: 'cancelled',
                }
              : {}

    setOrder((prev) => (prev ? { ...prev, ...statusPatch } : prev))
    if (endpoint === 'cancel') {
      setShowCancelBox(false)
    }

    try {
      setUpdating(true)
      setError('')
      const res = await fetch(`${BACKEND_URL}/delivery/orders/${order._id}/${endpoint}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update job status')
      }
      setNotes('')
      if (endpoint === 'cancel') {
        setCancelReason('')
      }
    } catch (err) {
      setOrder(prevOrder)
      setShowCancelBox(prevShowCancelBox)
      setError(err.message || 'Action failed')
    } finally {
      setUpdating(false)
    }
  }

  const toggleChecklist = (id) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    )
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="text-lg font-bold text-gray-900">Technician Sign In Required</h1>
        <Link
          href={`/login?next=/${jobId}`}
          className="px-5 py-2.5 rounded-xl bg-[#4361EE] text-white text-sm font-bold no-underline"
        >
          Sign In
        </Link>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="p-6 text-center space-y-4">
        <p className="text-sm text-red-600 font-semibold">{error || 'Job not found'}</p>
        <Link
          href="/"
          className="inline-block px-4 py-2 rounded-xl bg-gray-100 text-gray-800 text-xs font-bold no-underline"
        >
          ← Back to My Jobs
        </Link>
      </div>
    )
  }

  const stepIndex = getStepIndex(order.deliveryStatus, order.orderStatus)
  const isCancelled = order.deliveryStatus === 'cancelled' || order.orderStatus === 'cancelled'
  const isCompleted = order.deliveryStatus === 'delivered' || order.orderStatus === 'delivered'
  const addr = order.shippingAddress || {}

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/60 pb-10">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-4 py-3.5 flex items-center justify-between sticky top-0 z-30">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="text-xs font-bold text-gray-700 hover:text-[#4361EE] bg-transparent border-none cursor-pointer p-0"
        >
          ← My Jobs
        </button>
        <span className="font-mono text-xs font-extrabold text-[#4361EE]">
          #{order.orderNumber}
        </span>
      </header>

      <main className="p-4 space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        {/* Progress Stepper */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-gray-900 m-0">Installation Flow</h2>
            <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#4361EE]">
              {isCancelled ? 'Cancelled' : FLOW_STEPS[stepIndex]?.title}
            </span>
          </div>

          <div className="space-y-2.5 pt-1">
            {FLOW_STEPS.map((st, idx) => {
              const done = !isCancelled && idx <= stepIndex
              return (
                <div key={st.key} className="flex items-center gap-3">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                      done
                        ? 'bg-emerald-500 text-white'
                        : 'bg-gray-100 text-gray-400 border border-gray-200'
                    }`}
                  >
                    {done ? '✓' : idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold ${done ? 'text-gray-900' : 'text-gray-400'}`}>
                      {st.title}
                    </div>
                    <div className="text-[11px] text-gray-400">{st.desc}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Customer & Address Card */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 m-0">
              Customer Details
            </h3>
            {addr.phone && (
              <a
                href={`tel:${addr.phone}`}
                className="text-xs font-bold text-[#4361EE] no-underline"
              >
                📞 {addr.phone}
              </a>
            )}
          </div>
          <div className="text-sm font-bold text-gray-900">
            {addr.name || order.userId?.name || 'Customer'}
          </div>
          <p className="text-xs text-gray-600 leading-relaxed m-0">
            {[addr.addressLine1, addr.addressLine2, addr.city, addr.state, addr.pincode]
              .filter(Boolean)
              .join(', ')}
          </p>
        </div>

        {/* Items & Payment Card */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-4 space-y-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 m-0">
            Order Items
          </h3>
          <div className="divide-y divide-gray-100">
            {(order.items || []).map((item, idx) => (
              <div key={idx} className="py-2 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-gray-900">{item.productNameSnapshot}</div>
                  <div className="text-gray-500">
                    SKU: {item.skuSnapshot || '—'} · Qty: {item.quantity}
                  </div>
                </div>
                <span className="font-bold text-gray-900">
                  ₹{(item.totalPrice || item.unitPrice * item.quantity).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
            {order.freeSticker?.stickerId && (
              <div className="py-2 flex items-center justify-between text-xs bg-emerald-50/50 px-2 rounded-lg">
                <div>
                  <div className="font-bold text-emerald-800">
                    🎁 Free Sticker: {order.freeSticker.name}
                  </div>
                  <div className="text-emerald-600">
                    SKU: {order.freeSticker.sku || 'STICKER-FREE'} · Qty: 1
                  </div>
                </div>
                <span className="font-bold text-emerald-700">FREE</span>
              </div>
            )}
            {!(order.items || []).some((it) => {
              const txt = `${it.productNameSnapshot || ''} ${it.skuSnapshot || ''} ${it.productId?.categoryId?.name || ''}`.toLowerCase()
              return txt.includes('decorate') || txt.includes('dmk-')
            }) && (
              <div className="py-2 flex items-center justify-between text-xs text-gray-500">
                <span>✨ Decorate Me Kit</span>
              </div>
            )}
          </div>
          <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs font-extrabold">
            <span>
              {order.paymentStatus === 'paid' ? 'Paid Online' : 'Collect Cash / UPI (COD)'}
            </span>
            <span className="text-base text-[#4361EE]">
              ₹{(order.grandTotal || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Installation Checklist */}
        {!isCancelled && !isCompleted && (
          <div className="bg-white rounded-2xl border border-gray-200/90 p-4 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 m-0">
              Installation Checklist
            </h3>
            <div className="space-y-2">
              {checklist.map((c) => (
                <label
                  key={c.id}
                  className="flex items-center gap-2.5 text-xs text-gray-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={c.checked}
                    onChange={() => toggleChecklist(c.id)}
                    className="w-4 h-4 accent-[#4361EE]"
                  />
                  <span className={c.checked ? 'line-through text-gray-400' : ''}>{c.text}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Action Controls */}
        {!isCancelled && !isCompleted && (
          <div className="bg-white rounded-2xl border border-gray-200/90 p-4 space-y-3">
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional technician note for this step..."
              className="w-full p-3 rounded-xl border border-gray-200 text-xs resize-none outline-none focus:border-[#4361EE]"
            />

            {stepIndex === 0 && (
              <button
                type="button"
                disabled={updating}
                onClick={() => runAction('pickup', { notes })}
                className="w-full py-3 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white font-bold text-sm border-none cursor-pointer disabled:opacity-50"
              >
                {updating ? 'Updating...' : '1. Confirm Stock Pickup →'}
              </button>
            )}

            {stepIndex === 1 && (
              <button
                type="button"
                disabled={updating}
                onClick={() => runAction('out-for-delivery', { notes })}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm border-none cursor-pointer disabled:opacity-50"
              >
                {updating ? 'Updating...' : '2. Mark Out for Delivery →'}
              </button>
            )}

            {stepIndex === 2 && (
              <div className="space-y-3">
                {order.customerType !== 'business' && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                        Customer Delivery OTP *
                      </label>
                      <button
                        type="button"
                        disabled={resendingOtp || resendCooldown > 0}
                        onClick={handleResendCustomerOtp}
                        className="text-[11px] font-bold text-[#2563EB] hover:underline bg-transparent border-none cursor-pointer disabled:text-slate-400 disabled:no-underline disabled:cursor-not-allowed p-0"
                      >
                        {resendingOtp
                          ? 'Sending...'
                          : resendCooldown > 0
                            ? `Resend in ${resendCooldown}s`
                            : 'Resend OTP to Customer'}
                      </button>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={deliveryOtp}
                      onChange={(e) => setDeliveryOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Enter 6-digit OTP from customer"
                      className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2.5 text-center text-base font-extrabold tracking-[0.35em] text-[#102A56] outline-none focus:border-emerald-600"
                    />
                    {otpMessage && (
                      <p className="text-[11px] font-semibold text-emerald-800 m-0">{otpMessage}</p>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  disabled={
                    updating ||
                    (order.customerType !== 'business' && deliveryOtp.trim().length !== 6)
                  }
                  onClick={() =>
                    runAction('complete', {
                      notes,
                      ...(order.customerType !== 'business' ? { otp: deliveryOtp.trim() } : {}),
                    })
                  }
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm border-none cursor-pointer disabled:opacity-50"
                >
                  {updating
                    ? 'Verifying & Completing...'
                    : order.customerType !== 'business'
                      ? '3. Verify OTP & Complete Installation ✓'
                      : '3. Complete Installation & Deliver ✓'}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowCancelBox((v) => !v)}
              className="w-full py-2.5 rounded-xl border border-red-200 bg-white text-red-600 text-xs font-bold cursor-pointer"
            >
              {showCancelBox ? 'Hide Cancel Form' : 'Cancel / Report Issue'}
            </button>

            {showCancelBox && (
              <div className="space-y-2 pt-1">
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Reason for cancellation (e.g. customer unavailable)"
                  className="w-full h-10 px-3 rounded-xl border border-red-200 text-xs outline-none"
                />
                <button
                  type="button"
                  disabled={updating || !cancelReason.trim()}
                  onClick={() => runAction('cancel', { reason: cancelReason.trim() })}
                  className="w-full py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold border-none cursor-pointer disabled:opacity-50"
                >
                  Confirm Cancellation
                </button>
              </div>
            )}
          </div>
        )}

        {isCompleted && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center space-y-2">
            <div className="text-2xl">✓</div>
            <div className="text-sm font-extrabold text-emerald-800">
              Installation &amp; Delivery Completed!
            </div>
            <Link
              href="/"
              className="inline-block mt-2 px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold no-underline"
            >
              Back to My Jobs
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}

export default function TechnicianJobDetails({ params }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
        </div>
      }
    >
      <TechnicianJobDetailsContent params={params} />
    </Suspense>
  )
}
