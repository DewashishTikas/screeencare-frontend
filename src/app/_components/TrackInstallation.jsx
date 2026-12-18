'use client'

import { useState, useEffect, useCallback, useSyncExternalStore, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

function formatDateTime(val) {
  if (!val) return ''
  try {
    return new Date(val).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

function getProgressStage(order) {
  if (!order) return 1
  if (order.orderStatus === 'cancelled' || order.deliveryStatus === 'cancelled') return -1
  const ds = order.deliveryStatus
  if (ds === 'delivered' || order.orderStatus === 'delivered') return 5
  if (ds === 'out_for_delivery') return 4
  if (ds === 'picked_up') return 3
  if (ds === 'assigned' || order.assignedDeliveryPartnerId) return 2
  return 1
}

function buildFallbackInvoice(order, fallbackDetails) {
  if (!order && !fallbackDetails) return null
  if (order) {
    const addr = order.shippingAddress || {}
    const bill = order.billingAddress || addr
    const subtotal = Number(order.subtotal) || 0
    const tax = Number(order.tax) || 0
    const cgst = Math.round((tax / 2) * 100) / 100
    const sgst = Math.round((tax / 2) * 100) / 100
    const addrStr = [addr.addressLine1, addr.addressLine2, addr.city, addr.state, addr.pincode]
      .filter(Boolean)
      .join(', ')
    const billStr = [bill.addressLine1, bill.addressLine2, bill.city, bill.state, bill.pincode]
      .filter(Boolean)
      .join(', ')

    return {
      invoiceNumber: `INV-${order.orderNumber}`,
      orderNumber: order.orderNumber,
      orderDate: order.createdAt,
      customerType: order.customerType || 'consumer',
      billedTo: {
        name: bill.name || 'Customer',
        businessName: order.customerType === 'business' ? bill.businessName : null,
        gstin: order.customerType === 'business' ? bill.gstin : null,
        address: billStr || addrStr,
        phone: bill.phone || addr.phone || '',
      },
      shippedTo: {
        name: addr.name || 'Customer',
        address: addrStr,
        phone: addr.phone || '',
      },
      items: (order.items || []).map((it) => ({
        productName: it.productNameSnapshot || it.name,
        sku: it.skuSnapshot || it.sku || '—',
        quantity: it.quantity || 1,
        unitPrice: it.unitPrice || it.price || 0,
        totalPrice: it.totalPrice || (it.unitPrice || 0) * (it.quantity || 1),
      })),
      taxBreakdown: {
        taxableAmount: subtotal,
        cgst,
        sgst,
        totalTax: tax,
      },
      deliveryFee: order.deliveryFee || 0,
      discount: order.discount || 0,
      grandTotal: order.grandTotal || 0,
      paymentStatus: order.paymentStatus || 'pending',
    }
  }

  const total = Number(fallbackDetails.price) || 0
  const taxable = Math.round((total / 1.18) * 100) / 100
  const tax = Math.round((total - taxable) * 100) / 100
  return {
    invoiceNumber: `INV-${fallbackDetails.bookingId}`,
    orderNumber: fallbackDetails.bookingId,
    orderDate: new Date().toISOString(),
    customerType: 'consumer',
    billedTo: {
      name: 'Customer',
      address: fallbackDetails.address,
      phone: '',
    },
    shippedTo: {
      name: 'Customer',
      address: fallbackDetails.address,
      phone: '',
    },
    items: [
      {
        productName: fallbackDetails.phone,
        sku: '—',
        quantity: 1,
        unitPrice: taxable,
        totalPrice: taxable,
      },
    ],
    taxBreakdown: {
      taxableAmount: taxable,
      cgst: Math.round((tax / 2) * 100) / 100,
      sgst: Math.round((tax / 2) * 100) / 100,
      totalTax: tax,
    },
    deliveryFee: 0,
    discount: 0,
    grandTotal: total,
    paymentStatus: fallbackDetails.paymentMode === 'razorpay' ? 'paid' : 'pending',
  }
}

function TrackInstallationContent({ bookingDetails = {} }) {
  const searchParams = useSearchParams()
  const queryBookingId = searchParams?.get('bookingId')
  const queryPhone = searchParams?.get('phone')
  const queryProtector = searchParams?.get('protector')
  const queryPrice = searchParams?.get('price')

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
      if (!queryBookingId || parsed?.bookingId === queryBookingId) {
        savedBooking = parsed
      }
    } catch {}
  }

  const effectiveFallback =
    bookingDetails && Object.keys(bookingDetails).length > 0 ? bookingDetails : savedBooking || {}

  const [ordersList, setOrdersList] = useState([])
  const [activeOrder, setActiveOrder] = useState(null)
  const [searchInput, setSearchInput] = useState(queryBookingId || '')
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [cancelling, setCancelling] = useState(false)

  // Invoice & Print modal state
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false)
  const [invoiceData, setInvoiceData] = useState(null)
  const [loadingInvoice, setLoadingInvoice] = useState(false)

  const fetchOrderByIdOrNumber = useCallback(async (idOrNum) => {
    if (!idOrNum) return null
    const clean = String(idOrNum).replace(/^#/, '').trim()
    const res = await fetch(`${BACKEND_URL}/orders/${encodeURIComponent(clean)}`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    })
    if (!res.ok) return null
    const json = await res.json().catch(() => ({}))
    return json.data || null
  }, [])

  const savedBookingId = savedBooking?.bookingId || ''

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true)
      setErrorMsg('')
      const res = await fetch(`${BACKEND_URL}/orders?limit=20`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      })
      if (res.ok) {
        const json = await res.json().catch(() => ({}))
        const list = Array.isArray(json.data) ? json.data : []
        setOrdersList(list)

        const targetId = queryBookingId || savedBookingId || list[0]?._id
        if (targetId) {
          const detailed = await fetchOrderByIdOrNumber(targetId)
          if (detailed) {
            setActiveOrder(detailed)
          } else if (list[0]) {
            const firstDetailed = await fetchOrderByIdOrNumber(list[0]._id)
            setActiveOrder(firstDetailed || list[0])
          }
        }
      }
    } catch {
      // Fallback to localStorage / query params if backend unavailable
    } finally {
      setLoading(false)
    }
  }, [queryBookingId, savedBookingId, fetchOrderByIdOrNumber])

  useEffect(() => {
    const t = setTimeout(loadOrders, 0)
    return () => clearTimeout(t)
  }, [loadOrders])

  const handleSearchOrder = async (e) => {
    e.preventDefault()
    const q = searchInput.trim()
    if (!q) return
    setErrorMsg('')
    setLoading(true)
    try {
      const found = await fetchOrderByIdOrNumber(q)
      if (!found) {
        setErrorMsg(`No order found matching "${q}"`)
      } else {
        setActiveOrder(found)
      }
    } catch {
      setErrorMsg('Could not search order')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectOrder = async (id) => {
    setErrorMsg('')
    setLoading(true)
    try {
      const detailed = await fetchOrderByIdOrNumber(id)
      if (detailed) setActiveOrder(detailed)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenInvoice = async () => {
    setInvoiceModalOpen(true)
    setLoadingInvoice(true)
    try {
      if (activeOrder?._id) {
        const res = await fetch(`${BACKEND_URL}/orders/${activeOrder._id}/invoice`, {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        })
        if (res.ok) {
          const json = await res.json().catch(() => ({}))
          if (json.data) {
            setInvoiceData(json.data)
            setLoadingInvoice(false)
            return
          }
        }
      }
      setInvoiceData(
        buildFallbackInvoice(activeOrder, {
          bookingId: displayBookingId,
          phone: displayItemsLabel,
          address: displayAddress,
          price: displayPrice,
          paymentMode: displayPaymentMode,
        })
      )
    } finally {
      setLoadingInvoice(false)
    }
  }

  const handleCancelOrder = async () => {
    if (!activeOrder?._id) return
    if (!confirm('Are you sure you want to cancel this booking?')) return
    try {
      setCancelling(true)
      const res = await fetch(`${BACKEND_URL}/orders/${activeOrder._id}/cancel`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Cancelled by customer from Track Order page' }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Could not cancel booking')
      }
      await loadOrders()
    } catch (err) {
      setErrorMsg(err.message || 'Could not cancel booking')
    } finally {
      setCancelling(false)
    }
  }

  // Resolved display fields (Backend Order -> fallback to props/localStorage/query)
  const displayBookingId =
    activeOrder?.orderNumber || effectiveFallback.bookingId || queryBookingId || '#SP-1042'
  const displayItemsLabel = activeOrder?.items?.length
    ? activeOrder.items.map((it) => `${it.productNameSnapshot} × ${it.quantity}`).join(', ')
    : effectiveFallback.phoneName || queryPhone || 'Screen Protector Installation'
  const displayPaymentMode = activeOrder
    ? activeOrder.paymentStatus === 'paid'
      ? 'razorpay'
      : 'cod'
    : effectiveFallback.paymentMode || (queryProtector?.includes('Paid Online') ? 'razorpay' : 'cod')
  const displayAddress = activeOrder?.shippingAddress
    ? [
        activeOrder.shippingAddress.addressLine1,
        activeOrder.shippingAddress.addressLine2,
        activeOrder.shippingAddress.city,
        activeOrder.shippingAddress.state,
        activeOrder.shippingAddress.pincode,
      ]
        .filter(Boolean)
        .join(', ')
    : effectiveFallback.addressString || 'Address will appear once booking is loaded'
  const displayPrice = activeOrder?.grandTotal ?? effectiveFallback.totalPrice ?? queryPrice ?? 0
  const displaySchedule =
    activeOrder?.delivery?.deliveryNotes ||
    (effectiveFallback.date && effectiveFallback.slot
      ? `${effectiveFallback.date.full || effectiveFallback.date} · ${effectiveFallback.slot.time || effectiveFallback.slot}`
      : activeOrder?.createdAt
      ? `Placed on ${formatDateTime(activeOrder.createdAt)}`
      : 'Scheduled Slot')

  const stage = getProgressStage(activeOrder)
  const technician = activeOrder?.assignedDeliveryPartnerId || null
  const delivery = activeOrder?.delivery || null
  const isCancelled = stage === -1

  const steps = [
    {
      id: 1,
      title: 'Order Placed & Confirmed',
      desc: 'We received your booking and reserved your stock.',
      time: formatDateTime(activeOrder?.createdAt),
    },
    {
      id: 2,
      title: 'Technician Assigned',
      desc: technician
        ? `${technician.name} has been assigned to your installation.`
        : 'A verified technician will be assigned shortly.',
      time: '',
    },
    {
      id: 3,
      title: 'Stock Picked Up',
      desc: 'Technician has picked up your screen protector / cover from the hub.',
      time: formatDateTime(delivery?.pickupTime),
    },
    {
      id: 4,
      title: 'Technician On the Way',
      desc: 'Technician is heading to your doorstep.',
      time: formatDateTime(delivery?.outForDeliveryTime),
    },
    {
      id: 5,
      title: 'Installation Completed',
      desc: 'Protector applied & order delivered.',
      time: formatDateTime(delivery?.deliveryTime),
    },
  ]

  const statusBadgeText = isCancelled
    ? 'Cancelled'
    : stage >= 5
    ? 'Completed'
    : stage === 4
    ? 'Out for Delivery'
    : stage === 3
    ? 'Picked Up'
    : stage === 2
    ? 'Technician Assigned'
    : 'Confirmed'

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-16 font-sans text-gray-800">
      {/* Main Tracking Page (hidden when printing invoice) */}
      <div className={invoiceModalOpen ? 'print:hidden' : ''}>
        <div className="bg-white border-b border-gray-200/80 print:hidden">
          <div className="max-w-[1050px] mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900 no-underline"
            >
              <span>←</span>
              <span>Back to Home</span>
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenInvoice}
                className="px-3.5 py-1.5 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs font-bold border-none cursor-pointer"
              >
                🧾 View Invoice &amp; Print
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-[1050px] mx-auto px-5 sm:px-8 pt-6 space-y-6">
          {/* Search & Order Switcher */}
          <div className="bg-white rounded-2xl border border-gray-200/90 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between print:hidden">
            <form onSubmit={handleSearchOrder} className="flex gap-2 flex-1">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Enter Order Number (e.g. ORD-... or SC-...)"
                className="flex-1 h-10 px-3.5 rounded-xl border border-gray-300 text-xs sm:text-sm outline-none focus:border-[#4361EE]"
              />
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-[#4361EE] text-white text-xs font-bold border-none cursor-pointer"
              >
                Track
              </button>
            </form>

            {ordersList.length > 1 && (
              <select
                value={activeOrder?._id || ''}
                onChange={(e) => handleSelectOrder(e.target.value)}
                className="h-10 px-3 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-700"
              >
                {ordersList.map((o) => (
                  <option key={o._id} value={o._id}>
                    #{o.orderNumber} — ₹{o.grandTotal} ({o.deliveryStatus || o.orderStatus})
                  </option>
                ))}
              </select>
            )}
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight m-0">
                Track Your Order
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Live status for Order <span className="font-mono font-bold text-gray-800">{displayBookingId}</span>
              </p>
            </div>

            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border self-start sm:self-auto ${
                isCancelled
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : stage >= 5
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-blue-50 text-blue-700 border-blue-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isCancelled ? 'bg-red-500' : stage >= 5 ? 'bg-emerald-500' : 'bg-blue-600 animate-pulse'
                }`}
              />
              <span>{statusBadgeText}</span>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-sm text-gray-400">
              Loading live order status...
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Live Progress */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200/90 p-6 sm:p-7 shadow-2xs">
                <h2 className="text-base font-bold text-gray-900 pb-4 border-b border-gray-100 mb-6 m-0">
                  Installation &amp; Delivery Progress
                </h2>

                {isCancelled ? (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-semibold">
                    This order was cancelled. {delivery?.failedReason ? `Reason: ${delivery.failedReason}` : ''}
                  </div>
                ) : (
                  <div className="relative pl-8 space-y-6 before:absolute before:left-3.5 before:top-3 before:bottom-3 before:w-[2px] before:bg-gray-200">
                    {steps.map((st) => {
                      const done = st.id < stage || (stage === 5 && st.id === 5)
                      const current = st.id === stage && stage < 5
                      return (
                        <div key={st.id} className={`relative ${!done && !current ? 'opacity-55' : ''}`}>
                          <div
                            className={`absolute -left-8 top-0.5 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                              done
                                ? 'bg-emerald-500 text-white'
                                : current
                                ? 'bg-[#2563EB] text-white ring-4 ring-blue-50'
                                : 'bg-white border-2 border-gray-300 text-gray-400'
                            }`}
                          >
                            {done ? '✓' : st.id}
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-gray-900 m-0">{st.title}</h3>
                            <p className="text-xs text-gray-500 mt-1 mb-1 leading-relaxed">{st.desc}</p>
                            {st.time && <span className="text-[11px] font-semibold text-blue-600">{st.time}</span>}

                            {st.id === 2 && technician && (
                              <div className="mt-2 bg-[#f4f7fe] border border-blue-100 rounded-xl p-3 flex items-center justify-between gap-2">
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-bold text-gray-900">{technician.name}</span>
                                    {(technician.rating?.count || 0) === 0 ? (
                                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                                        No rating
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                        ★ {Number(technician.rating.average).toFixed(1)} ({technician.rating.count})
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-gray-500 mt-0.5">{technician.phone || 'Assigned Technician'}</div>
                                </div>
                                {technician.phone && (
                                  <a
                                    href={`tel:${technician.phone}`}
                                    className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-bold text-blue-600 no-underline"
                                  >
                                    📞 Call
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {Array.isArray(activeOrder?.timeline) && activeOrder.timeline.length > 0 && (
                  <div className="mt-6 pt-5 border-t border-gray-100 space-y-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 m-0">
                      Activity Log
                    </h3>
                    <div className="space-y-1.5">
                      {activeOrder.timeline.map((ev, idx) => (
                        <div key={idx} className="text-xs text-gray-600 flex justify-between gap-3">
                          <span>• {ev.notes || ev.status}</span>
                          <span className="text-gray-400 shrink-0">{formatDateTime(ev.timestamp)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Booking Details + Invoice + Actions */}
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-white rounded-2xl border border-gray-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                    <h2 className="text-sm font-bold text-gray-900 m-0">Order Details</h2>
                    <span className="text-[11px] font-extrabold font-mono text-[#2563EB] bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded">
                      {displayBookingId}
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <span className="font-bold text-gray-400 uppercase text-[10px] block">Items</span>
                      <div className="font-bold text-gray-900 mt-0.5">{displayItemsLabel}</div>
                    </div>
                    <div>
                      <span className="font-bold text-gray-400 uppercase text-[10px] block">Schedule / Info</span>
                      <div className="text-gray-700 mt-0.5">{displaySchedule}</div>
                    </div>
                    <div>
                      <span className="font-bold text-gray-400 uppercase text-[10px] block">Installation Address</span>
                      <div className="text-gray-700 mt-0.5 leading-snug">{displayAddress}</div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-500">
                      {displayPaymentMode === 'razorpay' ? 'Amount Paid (Online)' : 'Amount to Pay (COD)'}
                    </span>
                    <span className="text-lg font-extrabold text-gray-900">
                      ₹{Number(displayPrice).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1 print:hidden">
                    <button
                      type="button"
                      onClick={handleOpenInvoice}
                      className="py-2.5 px-3 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs font-bold border-none cursor-pointer"
                    >
                      🧾 Invoice &amp; Print
                    </button>
                    {!isCancelled && stage < 5 && activeOrder?._id && (
                      <button
                        type="button"
                        disabled={cancelling}
                        onClick={handleCancelOrder}
                        className="py-2.5 px-3 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {cancelling ? 'Cancelling...' : 'Cancel Order'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Invoice & Print Modal / Printable Sheet ── */}
      {invoiceModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-start sm:items-center justify-center pt-20 pb-8 px-4 overflow-y-auto print:static print:bg-white print:p-0 print:block">
          <div className="bg-white rounded-2xl max-w-[760px] w-full max-h-[85vh] overflow-y-auto px-6 pb-6 pt-0 sm:px-8 sm:pb-8 sm:pt-0 shadow-2xl space-y-6 print:max-h-none print:overflow-visible print:shadow-none print:rounded-none print:max-w-full print:p-4">
            {/* Modal Action Bar (hidden when printing) */}
            <div className="sticky top-0 bg-white z-10 flex items-center justify-between border-b border-gray-200 pt-5 pb-4 sm:pt-6 print:hidden">
              <h2 className="text-base font-extrabold text-gray-900 m-0">Tax Invoice</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs font-bold border-none cursor-pointer"
                >
                  🖨️ Print Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceModalOpen(false)}
                  className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs font-bold text-gray-700 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {loadingInvoice || !invoiceData ? (
              <div className="py-12 text-center text-sm text-gray-400">Generating invoice...</div>
            ) : (
              <div className="space-y-6 text-xs sm:text-sm">
                {/* Invoice Header */}
                <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-gray-200 pb-4">
                  <div>
                    <div className="text-xl font-black text-[#4361EE]">Apexguard ScreenCare</div>
                    <p className="text-xs text-gray-500 m-0 mt-0.5">
                      Doorstep Screen Protection &amp; Accessories
                    </p>
                  </div>
                  <div className="sm:text-right text-xs space-y-0.5">
                    <div className="font-extrabold text-gray-900">
                      Invoice: <span className="font-mono">{invoiceData.invoiceNumber}</span>
                    </div>
                    <div className="text-gray-600">
                      Order: <span className="font-mono">{invoiceData.orderNumber}</span>
                    </div>
                    <div className="text-gray-500">Date: {formatDateTime(invoiceData.orderDate)}</div>
                    <div className="uppercase font-bold text-[#4361EE]">
                      {invoiceData.customerType} •{' '}
                      {invoiceData.paymentStatus === 'paid' ? 'PAID ONLINE' : 'CASH ON DELIVERY'}
                    </div>
                  </div>
                </div>

                {/* Billed To & Shipped To */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1">
                    <div className="font-bold text-gray-400 uppercase text-[10px]">Billed To</div>
                    <div className="font-bold text-gray-900">
                      {invoiceData.billedTo?.businessName || invoiceData.billedTo?.name}
                    </div>
                    {invoiceData.billedTo?.gstin && (
                      <div className="font-mono text-gray-700">GSTIN: {invoiceData.billedTo.gstin}</div>
                    )}
                    <div className="text-gray-600">{invoiceData.billedTo?.address}</div>
                    {invoiceData.billedTo?.phone && (
                      <div className="text-gray-600">Phone: {invoiceData.billedTo.phone}</div>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1">
                    <div className="font-bold text-gray-400 uppercase text-[10px]">Shipped / Installed At</div>
                    <div className="font-bold text-gray-900">{invoiceData.shippedTo?.name}</div>
                    <div className="text-gray-600">{invoiceData.shippedTo?.address}</div>
                    {invoiceData.shippedTo?.phone && (
                      <div className="text-gray-600">Phone: {invoiceData.shippedTo.phone}</div>
                    )}
                  </div>
                </div>

                {/* Items Table */}
                <div className="overflow-x-auto border border-gray-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase">
                      <tr>
                        <th className="py-2.5 px-3">Item</th>
                        <th className="py-2.5 px-3">SKU</th>
                        <th className="py-2.5 px-3 text-right">Qty</th>
                        <th className="py-2.5 px-3 text-right">Rate</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(invoiceData.items || []).map((it, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-3 font-semibold text-gray-900">{it.productName}</td>
                          <td className="py-2.5 px-3 font-mono text-gray-500">{it.sku}</td>
                          <td className="py-2.5 px-3 text-right">{it.quantity}</td>
                          <td className="py-2.5 px-3 text-right">₹{Number(it.unitPrice).toLocaleString('en-IN')}</td>
                          <td className="py-2.5 px-3 text-right font-bold">
                            ₹{Number(it.totalPrice).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="flex justify-end">
                  <div className="w-full sm:w-72 space-y-1.5 text-xs">
                    <div className="flex justify-between text-gray-600">
                      <span>Taxable Subtotal</span>
                      <span>₹{Number(invoiceData.taxBreakdown?.taxableAmount || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>CGST (9%)</span>
                      <span>₹{Number(invoiceData.taxBreakdown?.cgst || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>SGST (9%)</span>
                      <span>₹{Number(invoiceData.taxBreakdown?.sgst || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Delivery &amp; Installation</span>
                      <span>
                        {invoiceData.deliveryFee === 0 ? 'FREE' : `₹${invoiceData.deliveryFee}`}
                      </span>
                    </div>
                    <div className="border-t border-gray-200 pt-2 flex justify-between text-base font-extrabold text-gray-900">
                      <span>Grand Total</span>
                      <span className="text-[#4361EE]">
                        ₹{Number(invoiceData.grandTotal || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function TrackInstallation({ bookingDetails }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
          <div className="w-10 h-10 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
        </div>
      }
    >
      <TrackInstallationContent bookingDetails={bookingDetails} />
    </Suspense>
  )
}
