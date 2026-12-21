'use client'

import { useEffect, useMemo, useState } from 'react'
import { Gift, AlertTriangle, Loader2 } from 'lucide-react'
import VendorShell from '../_components/VendorShell'
import { vendorFetch } from '../../_lib/vendorApi'

const ORDER_STATUSES = [
  'all',
  'pending',
  'confirmed',
  'packed',
  'dispatched',
  'delivered',
  'cancelled',
]

const ORDER_BADGE = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  packed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  dispatched: 'bg-purple-50 text-purple-700 border-purple-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
}

const NEXT_ACTION = {
  pending: { next: 'confirmed', label: 'Confirm Order' },
  confirmed: { next: 'packed', label: 'Mark Packed' },
  packed: { next: 'dispatched', label: 'Mark Dispatched' },
  dispatched: { next: 'delivered', label: 'Mark Delivered' },
}

const NEXT_STICKER_ACTION = {
  PENDING: { next: 'PACKED', label: 'Mark Sticker Packed' },
  PACKED: { next: 'DISPATCHED', label: 'Mark Sticker Dispatched' },
  DISPATCHED: { next: 'FULFILLED', label: 'Mark Sticker Fulfilled' },
}

function OrdersContent() {
  const [orders, setOrders] = useState([])
  const [stickerInventory, setStickerInventory] = useState(null)
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [pkgInputs, setPkgInputs] = useState({})

  const markReadyForFulfilment = async (order) => {
    const prevOrders = orders
    const dims = pkgInputs[order._id] || {}
    const payload = {
      readyForFulfilment: true,
      packageWeight: Number(dims.weight ?? order.packageWeight ?? 0.5),
      packageLength: Number(dims.length ?? order.packageLength ?? 15),
      packageBreadth: Number(dims.breadth ?? order.packageBreadth ?? 12),
      packageHeight: Number(dims.height ?? order.packageHeight ?? 5),
    }
    setOrders((curr) =>
      curr.map((o) =>
        o._id === order._id
          ? {
              ...o,
              ...payload,
              apexguardFulfilmentStatus: 'READY_FOR_APEXGUARD',
              status: 'packed',
            }
          : o
      )
    )
    try {
      const res = await vendorFetch(`/api/vendor/orders/${order._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      })
      setOrders((curr) => curr.map((o) => (o._id === order._id ? res.order : o)))
    } catch {
      setOrders(prevOrders)
    }
  }

  useEffect(() => {
    let active = true
    vendorFetch('/api/vendor/orders')
      .then((res) => {
        if (!active) return
        setOrders(res.orders || [])
        setStickerInventory(res.stickerInventory || null)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const updateStatus = async (orderId, status) => {
    const prevOrders = orders
    setOrders((curr) => curr.map((o) => (o._id === orderId ? { ...o, status } : o)))
    try {
      const res = await vendorFetch(`/api/vendor/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setOrders((curr) => curr.map((o) => (o._id === orderId ? res.order : o)))
    } catch {
      setOrders(prevOrders)
    }
  }

  const updateStickerStatus = async (orderId, fulfilmentStatus) => {
    const prevOrders = orders
    setOrders((curr) =>
      curr.map((o) =>
        o._id === orderId
          ? {
              ...o,
              complimentaryItem: {
                ...(o.complimentaryItem || {}),
                fulfilmentStatus,
              },
            }
          : o
      )
    )
    try {
      const res = await vendorFetch(`/api/vendor/orders/${orderId}/sticker-status`, {
        method: 'PATCH',
        body: JSON.stringify({ fulfilmentStatus }),
      })
      setOrders((curr) => curr.map((o) => (o._id === orderId ? res.order : o)))
    } catch {
      setOrders(prevOrders)
    }
  }

  const visible = useMemo(() => {
    if (filter === 'all') return orders
    return orders.filter((o) => o.status === filter)
  }, [orders, filter])

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#4361EE]" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-zinc-950 m-0">Supply Orders</h1>
        <p className="text-sm text-zinc-500 mt-1 mb-0">
          Track and fulfil procurement orders placed by ApexGuard hubs, including complimentary promotional sticker kits.
        </p>
      </div>

      {stickerInventory?.insufficient && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Sticker Inventory Warning: Promotional Decorate Me Sticker Kit stock is 0. Please notify Admin before packing eligible orders.
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {ORDER_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize cursor-pointer ${
              filter === st
                ? 'bg-[#4361EE] text-white border-none'
                : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center text-sm text-zinc-500">
          No supply orders found.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((order) => {
            const action = NEXT_ACTION[order.status]
            const hasFreeSticker = Boolean(order.complimentaryItem?.isFree && order.complimentaryItem?.name)
            const stickerStatus = order.complimentaryItem?.fulfilmentStatus || 'PENDING'
            const nextStickerAction = NEXT_STICKER_ACTION[stickerStatus]

            return (
              <div
                key={order._id}
                className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-zinc-950">
                        #{order.orderNumber}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          ORDER_BADGE[order.status] || ORDER_BADGE.pending
                        }`}
                      >
                        {order.status}
                      </span>
                      {hasFreeSticker && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#DBEAFE] border border-[#2563EB]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#102A56]">
                          <Gift className="h-3 w-3 text-[#2563EB]" />
                          FREE STICKER INCLUDED
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 m-0">
                      Destination: {order.destinationHub} • {order.items?.length || 0} SKU(s) • ₹
                      {Number(order.totalAmount || 0).toLocaleString('en-IN')}
                    </p>
                  </div>

                  {action && (
                    <button
                      type="button"
                      onClick={() => updateStatus(order._id, action.next)}
                      className="rounded-full bg-[#4361EE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer shrink-0"
                    >
                      {action.label}
                    </button>
                  )}
                </div>

                {/* ApexGuard Fulfilment Readiness (No Shiprocket controls) */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-zinc-900">
                      ApexGuard Fulfilment Status:{' '}
                      <span className="text-[#2563EB]">
                        {(order.apexguardFulfilmentStatus || 'AWAITING_PREPARATION').replace(/_/g, ' ')}
                      </span>
                    </div>
                    {!order.readyForFulfilment && order.status !== 'cancelled' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          placeholder="Weight (kg)"
                          defaultValue={order.packageWeight || 0.5}
                          onChange={(e) =>
                            setPkgInputs((prev) => ({
                              ...prev,
                              [order._id]: { ...(prev[order._id] || {}), weight: e.target.value },
                            }))
                          }
                          className="w-24 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs"
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="L (cm)"
                          defaultValue={order.packageLength || 15}
                          onChange={(e) =>
                            setPkgInputs((prev) => ({
                              ...prev,
                              [order._id]: { ...(prev[order._id] || {}), length: e.target.value },
                            }))
                          }
                          className="w-20 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs"
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="B (cm)"
                          defaultValue={order.packageBreadth || 12}
                          onChange={(e) =>
                            setPkgInputs((prev) => ({
                              ...prev,
                              [order._id]: { ...(prev[order._id] || {}), breadth: e.target.value },
                            }))
                          }
                          className="w-20 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs"
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="H (cm)"
                          defaultValue={order.packageHeight || 5}
                          onChange={(e) =>
                            setPkgInputs((prev) => ({
                              ...prev,
                              [order._id]: { ...(prev[order._id] || {}), height: e.target.value },
                            }))
                          }
                          className="w-20 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs"
                        />
                      </div>
                    )}
                  </div>
                  {!order.readyForFulfilment && order.status !== 'cancelled' ? (
                    <button
                      type="button"
                      onClick={() => markReadyForFulfilment(order)}
                      className="rounded-full bg-[#102A56] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e3a8a] border-none cursor-pointer shrink-0"
                    >
                      Ready for ApexGuard Fulfilment
                    </button>
                  ) : (
                    order.readyForFulfilment && (
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                        Ready for ApexGuard Pickup
                      </span>
                    )
                  )}
                </div>

                {/* Dedicated Complimentary Promotional Items Section */}
                {hasFreeSticker && (
                  <div className="rounded-xl border border-[#2563EB]/25 bg-[#DBEAFE]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 text-xs">
                      <div className="font-extrabold uppercase tracking-wider text-[#102A56]">
                        Promotional Items (Include in Same Shipment)
                      </div>
                      <div className="font-bold text-zinc-900">
                        {order.complimentaryItem.name} • Quantity: {order.complimentaryItem.quantity || 1}
                      </div>
                      <div className="text-zinc-600">
                        Customer payable amount: <strong className="text-[#2563EB]">₹0 (Complimentary)</strong> • Offer: First 10 Customers Promotion
                      </div>
                      <div className="text-zinc-700">
                        Fulfilment status: <strong className="uppercase text-[#102A56]">{stickerStatus}</strong>
                      </div>
                    </div>

                    {nextStickerAction && (
                      <button
                        type="button"
                        onClick={() => updateStickerStatus(order._id, nextStickerAction.next)}
                        className="rounded-full bg-[#102A56] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e3a8a] border-none cursor-pointer shrink-0"
                      >
                        {nextStickerAction.label}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function VendorOrdersPage() {
  return <VendorShell>{() => <OrdersContent />}</VendorShell>
}
