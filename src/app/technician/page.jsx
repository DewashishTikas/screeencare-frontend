'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '../_context/AuthContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

const STATUS_BADGE = {
  assigned: { label: 'ASSIGNED', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  picked_up: { label: 'PICKED UP', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  out_for_delivery: { label: 'OUT FOR DELIVERY', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  delivered: { label: 'COMPLETED', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'CANCELLED', cls: 'bg-red-50 text-red-700 border-red-200' },
}

export default function TechnicianDashboard() {
  const router = useRouter()
  const { user, loading: authLoading, logout } = useAuth()
  const [onDuty, setOnDuty] = useState(true)
  const [activeTab, setActiveTab] = useState('inProgress') // 'inProgress' | 'completed'
  const [navTab, setNavTab] = useState('jobs') // 'jobs' | 'earnings'
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const savedDuty = localStorage.getItem('screencare_tech_duty')
        if (savedDuty === 'false') setOnDuty(false)
      } catch {}
    }, 0)
    return () => clearTimeout(t)
  }, [])

  const toggleDuty = () => {
    setOnDuty((prev) => {
      const next = !prev
      try {
        localStorage.setItem('screencare_tech_duty', String(next))
      } catch {}
      return next
    })
  }

  const isAuthorized = Boolean(user && (user.role === 'technician' || user.role === 'admin'))

  const fetchMyOrders = useCallback(async () => {
    if (!isAuthorized) return
    try {
      setLoadingOrders(true)
      setError('')
      const res = await fetch(`${BACKEND_URL}/delivery/my-orders?limit=50`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load assigned jobs')
      }
      setOrders(Array.isArray(json.data) ? json.data : [])
    } catch (err) {
      setError(err.message || 'Could not load jobs')
    } finally {
      setLoadingOrders(false)
    }
  }, [isAuthorized])

  useEffect(() => {
    if (!authLoading && isAuthorized) {
      const t = setTimeout(fetchMyOrders, 0)
      return () => clearTimeout(t)
    }
    if (!authLoading && !isAuthorized) {
      const t = setTimeout(() => setLoadingOrders(false), 0)
      return () => clearTimeout(t)
    }
  }, [authLoading, isAuthorized, fetchMyOrders])

  const grouped = useMemo(() => {
    const inProgress = []
    const completed = []
    for (const o of orders) {
      const ds = o.deliveryStatus || 'assigned'
      if (ds === 'delivered' || o.orderStatus === 'delivered') {
        completed.push(o)
      } else if (ds !== 'cancelled' && o.orderStatus !== 'cancelled' && ds !== 'failed') {
        inProgress.push(o)
      }
    }
    return { inProgress, completed }
  }, [orders])

  const filteredJobs = grouped[activeTab] || []
  const totalCompletedRevenue = useMemo(
    () => grouped.completed.reduce((sum, o) => sum + (o.grandTotal || 0), 0),
    [grouped.completed]
  )

  const initials = (user?.name || 'TC')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#4361EE] flex items-center justify-center text-2xl font-bold">
          🛠️
        </div>
        <h1 className="text-xl font-extrabold text-gray-900 m-0">Technician Portal</h1>
        <p className="text-sm text-gray-500 max-w-xs m-0">
          {user
            ? 'Your account does not have technician access. Please sign in with a technician account.'
            : 'Please sign in with your technician account to view and update assigned installations.'}
        </p>
        <Link
          href="/login?next=/technician"
          className="px-6 py-3 rounded-xl bg-[#4361EE] text-white text-sm font-bold no-underline hover:bg-[#3451de]"
        >
          Sign In as Technician
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      {/* Top Bar */}
      <header className="bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-xs ring-2 ring-blue-100">
            <span>{initials}</span>
          </div>
          <div>
            <span className="text-[11px] font-medium text-gray-400 block leading-tight">
              Technician Portal
            </span>
            <strong className="text-sm font-bold text-gray-900 block leading-tight mt-0.5">
              {user.name}
            </strong>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* On Duty / Off Duty Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={onDuty}
            onClick={toggleDuty}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
              onDuty
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-gray-100 text-gray-600 border-gray-200'
            }`}
          >
            <span>{onDuty ? 'On Duty' : 'Off Duty'}</span>
            <span
              className={`w-8 h-4.5 rounded-full p-0.5 flex items-center transition-colors ${
                onDuty ? 'bg-emerald-500 justify-end' : 'bg-gray-400 justify-start'
              }`}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
            </span>
          </button>

          <button
            type="button"
            onClick={async () => {
              await logout()
              router.push('/login?next=/technician')
            }}
            title="Sign Out"
            aria-label="Sign Out"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer transition-colors"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </header>

      {navTab === 'jobs' ? (
        <main className="p-4 space-y-4 flex-1">
          {!user?.phone?.trim() && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center justify-between gap-3"
            >
              <span>
                ⚠️ No contact number saved. You will <strong>not receive notifications</strong> for new jobs.
              </span>
              <Link
                href="/technician/profile"
                className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-600 text-white font-bold no-underline text-[11px]"
              >
                Add No.
              </Link>
            </div>
          )}
          {!onDuty && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold text-center">
              You are currently Off Duty. Toggle On Duty to receive new installation jobs.
            </div>
          )}

          {/* Summary Strip: In Progress | Completed (non-clickable) */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-white rounded-2xl border border-gray-200/80 p-3 text-center">
              <div className="text-lg font-extrabold text-amber-600">{grouped.inProgress.length}</div>
              <div className="text-[11px] font-semibold text-gray-500">In Progress</div>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200/80 p-3 text-center">
              <div className="text-lg font-extrabold text-emerald-600">{grouped.completed.length}</div>
              <div className="text-[11px] font-semibold text-gray-500">Completed</div>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex bg-gray-100 p-1 rounded-xl gap-1 flex-1">
              {[
                { key: 'inProgress', label: `In Progress (${grouped.inProgress.length})` },
                { key: 'completed', label: `Completed (${grouped.completed.length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold border-none cursor-pointer transition-all ${
                    activeTab === t.key
                      ? 'bg-white text-[#4361EE] shadow-2xs'
                      : 'bg-transparent text-gray-500'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={fetchMyOrders}
              className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
            >
              ↻
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {loadingOrders ? (
            <div className="py-12 text-center text-sm text-gray-400">Loading assigned jobs...</div>
          ) : filteredJobs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-8 text-center text-sm text-gray-500">
              No {activeTab} jobs assigned right now.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredJobs.map((order) => {
                const badge = STATUS_BADGE[order.deliveryStatus] || STATUS_BADGE.assigned
                const firstItem = order.items?.[0]
                const totalQty = (order.items || []).reduce((s, i) => s + (i.quantity || 1), 0)
                const addr = order.shippingAddress || {}
                const isCompleted =
                  order.deliveryStatus === 'delivered' || order.orderStatus === 'delivered'
                const earned = Math.max(99, Math.round((Number(order.grandTotal) || 0) * 0.15))

                return (
                  <div
                    key={order._id}
                    className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#4361EE]">
                        #{order.orderNumber}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div>
                      <div className="text-sm font-bold text-gray-900">
                        {firstItem?.productNameSnapshot || 'Screen Protector Installation'}
                        {order.items?.length > 1 ? ` +${order.items.length - 1} more` : ''}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        Qty: {totalQty} · Order Total: ₹{(order.grandTotal || 0).toLocaleString('en-IN')} (
                        {order.paymentStatus === 'paid' ? 'Paid Online' : 'COD'})
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {order.freeSticker?.stickerId && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            🎁 Sticker: {order.freeSticker.name} (FREE)
                          </span>
                        )}
                        {(order.items || []).some((it) => {
                          const txt = `${it.productNameSnapshot || ''} ${it.skuSnapshot || ''} ${it.productId?.categoryId?.name || ''}`.toLowerCase()
                          return txt.includes('decorate') || txt.includes('dmk-')
                        }) ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                            ✨ Decorate Me Kit Included
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-500">
                            Decorate Me Kit: Not available
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1">
                      <div className="font-bold text-gray-900">
                        {addr.name || order.userId?.name || 'Customer'} · {addr.phone || ''}
                      </div>
                      <div className="text-gray-600 leading-snug">
                        {[addr.addressLine1, addr.addressLine2, addr.city, addr.state, addr.pincode]
                          .filter(Boolean)
                          .join(', ')}
                      </div>
                    </div>

                    {isCompleted ? (
                      <div className="pt-1">
                        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                          <span className="font-bold text-emerald-800">Money Earned</span>
                          <span className="font-extrabold text-emerald-700 text-sm">
                            +₹{earned.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 pt-1">
                        {addr.phone && (
                          <a
                            href={`tel:${addr.phone}`}
                            className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 hover:bg-gray-50 no-underline"
                          >
                            📞 Call
                          </a>
                        )}
                        <Link
                          href={`/technician/${order._id}`}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs font-bold text-center no-underline"
                        >
                          Open Job Flow →
                        </Link>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </main>
      ) : (
        <main className="p-4 space-y-4 flex-1">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Completed Order Value
            </span>
            <div className="text-3xl font-black text-[#4361EE]">
              ₹{totalCompletedRevenue.toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-gray-500 m-0">
              Across {grouped.completed.length} completed installation{grouped.completed.length === 1 ? '' : 's'}
            </p>
          </div>
        </main>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 flex z-40">
        <button
          type="button"
          onClick={() => setNavTab('jobs')}
          className={`flex-1 py-3 text-xs font-bold border-none bg-transparent cursor-pointer ${
            navTab === 'jobs' ? 'text-[#4361EE]' : 'text-gray-500'
          }`}
        >
          🛠️ My Jobs
        </button>
        <Link
          href="/technician/earnings"
          className="flex-1 py-3 text-xs font-bold text-center text-gray-500 hover:text-[#4361EE] no-underline"
        >
          💰 Earnings
        </Link>
        <Link
          href="/technician/profile"
          className="flex-1 py-3 text-xs font-bold text-center text-gray-500 hover:text-[#4361EE] no-underline"
        >
          👤 Profile
        </Link>
      </nav>
    </div>
  )
}
