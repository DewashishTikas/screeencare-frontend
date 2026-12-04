'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '../../_context/AuthContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

export default function TechnicianEarningsPage() {
  const { user, loading: authLoading } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const isAuthorized = Boolean(user && (user.role === 'technician' || user.role === 'admin'))

  const fetchEarnings = useCallback(async () => {
    if (!isAuthorized) return
    try {
      setLoading(true)
      setError('')
      const res = await fetch(`${BACKEND_URL}/delivery/earnings`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load earnings')
      }
      setData(json.data || null)
    } catch (err) {
      setError(err.message || 'Could not load earnings')
    } finally {
      setLoading(false)
    }
  }, [isAuthorized])

  useEffect(() => {
    if (!authLoading && isAuthorized) {
      const t = setTimeout(fetchEarnings, 0)
      return () => clearTimeout(t)
    }
    if (!authLoading && !isAuthorized) {
      const t = setTimeout(() => setLoading(false), 0)
      return () => clearTimeout(t)
    }
  }, [authLoading, isAuthorized, fetchEarnings])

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
          💰
        </div>
        <h1 className="text-xl font-extrabold text-gray-900 m-0">Technician Earnings</h1>
        <p className="text-sm text-gray-500 max-w-xs m-0">
          Please sign in with your technician account to view your earnings and payout history.
        </p>
        <Link
          href="/login?next=/technician/earnings"
          className="px-6 py-3 rounded-xl bg-[#4361EE] text-white text-sm font-bold no-underline hover:bg-[#3451de]"
        >
          Sign In as Technician
        </Link>
      </div>
    )
  }

  const summary = data?.summary || {
    totalEarnings: 0,
    totalCompletedJobs: 0,
    todayEarnings: 0,
    todayJobs: 0,
    weekEarnings: 0,
    weekJobs: 0,
    monthEarnings: 0,
    monthJobs: 0,
    codCollected: 0,
    onlinePaidCount: 0,
    codCount: 0,
  }
  const payouts = data?.payouts || []

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div>
          <span className="text-[11px] font-medium text-gray-400 block leading-tight">
            Technician Portal
          </span>
          <h1 className="text-base font-extrabold text-gray-900 m-0 mt-0.5">My Earnings</h1>
        </div>
        <button
          type="button"
          onClick={fetchEarnings}
          className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
        >
          ↻ Refresh
        </button>
      </header>

      <main className="p-4 space-y-4 flex-1">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-gray-400">Loading earnings...</div>
        ) : (
          <>
            {/* Total Earnings Hero Card */}
            <div className="bg-gradient-to-br from-[#4361EE] to-indigo-700 rounded-2xl p-5 text-white shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-100 uppercase tracking-wider">
                  Total Earnings
                </span>
                <span className="text-[11px] font-bold bg-white/15 px-2.5 py-0.5 rounded-full">
                  {summary.totalCompletedJobs} Completed
                </span>
              </div>
              <div className="text-3xl font-black tracking-tight">
                ₹{summary.totalEarnings.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-blue-100 m-0">
                15% installation commission (min ₹99 per completed job)
              </p>
            </div>

            {/* Today / Week / Month Breakdown */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-white rounded-2xl border border-gray-200/80 p-3 text-center">
                <div className="text-[11px] font-semibold text-gray-400">Today</div>
                <div className="text-base font-extrabold text-gray-900 mt-0.5">
                  ₹{summary.todayEarnings.toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-gray-500">{summary.todayJobs} jobs</div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200/80 p-3 text-center">
                <div className="text-[11px] font-semibold text-gray-400">This Week</div>
                <div className="text-base font-extrabold text-gray-900 mt-0.5">
                  ₹{summary.weekEarnings.toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-gray-500">{summary.weekJobs} jobs</div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200/80 p-3 text-center">
                <div className="text-[11px] font-semibold text-gray-400">This Month</div>
                <div className="text-base font-extrabold text-[#4361EE] mt-0.5">
                  ₹{summary.monthEarnings.toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-gray-500">{summary.monthJobs} jobs</div>
              </div>
            </div>

            {/* COD & Payment Split */}
            <div className="bg-white rounded-2xl border border-gray-200/80 p-4 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-gray-900">COD Cash Collected</div>
                <div className="text-gray-500 mt-0.5">
                  {summary.codCount} COD · {summary.onlinePaidCount} Online jobs
                </div>
              </div>
              <div className="text-base font-extrabold text-emerald-600">
                ₹{summary.codCollected.toLocaleString('en-IN')}
              </div>
            </div>

            {/* Completed Job Payout History */}
            <div className="space-y-2.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 m-0 px-1">
                Completed Job Earnings
              </h2>

              {payouts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200/80 p-8 text-center text-sm text-gray-500">
                  No completed jobs yet. Complete an installation to see your earnings here.
                </div>
              ) : (
                payouts.map((p) => (
                  <Link
                    key={p.orderId}
                    href={`/technician/${p.orderId}`}
                    className="block bg-white rounded-2xl border border-gray-200/90 p-4 no-underline hover:border-blue-300 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#4361EE]">
                        #{p.orderNumber}
                      </span>
                      <span className="text-sm font-extrabold text-emerald-600">
                        +₹{p.earning.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-gray-900 mt-1">
                      {p.firstItemName} ({p.itemsCount} item{p.itemsCount === 1 ? '' : 's'})
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-gray-500 mt-1">
                      <span>
                        {p.customerName}
                        {p.city ? ` · ${p.city}` : ''}
                      </span>
                      <span>
                        {new Date(p.completedAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 flex z-40">
        <Link
          href="/technician"
          className="flex-1 py-3 text-xs font-bold text-center text-gray-500 hover:text-gray-900 no-underline"
        >
          🛠️ My Jobs
        </Link>
        <Link
          href="/technician/earnings"
          className="flex-1 py-3 text-xs font-bold text-center text-[#4361EE] no-underline"
        >
          💰 Earnings
        </Link>
        <Link
          href="/technician/profile"
          className="flex-1 py-3 text-xs font-bold text-center text-gray-500 hover:text-gray-900 no-underline"
        >
          👤 Profile
        </Link>
      </nav>
    </div>
  )
}
