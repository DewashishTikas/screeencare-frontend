'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BarChart3, Lock, Loader2 } from 'lucide-react'
import VendorShell from '../_components/VendorShell'
import { vendorFetch } from '../../_lib/vendorApi'
import { vendorPath } from '../../_lib/vendorRouting'

function AnalyticsContent({ entitlements }) {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    vendorFetch('/api/vendor/dashboard/overview')
      .then((res) => {
        if (active) setOverview(res)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
      </div>
    )
  }

  const tier = entitlements?.analyticsTier || 'basic'
  const kpis = overview?.kpis || {}

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-zinc-950 m-0">
            Supplier Analytics &amp; Reports
          </h1>
          <p className="text-sm text-zinc-500 mt-1 mb-0">
            {entitlements?.supplyReports} reporting • Tier:{' '}
            <span className="capitalize font-semibold">{tier}</span>
          </p>
        </div>
        {tier !== 'detailed' && (
          <Link
            href={vendorPath('/change-plan')}
            className="rounded-full bg-[#4361EE] hover:bg-[#3451de] px-4 py-2 text-xs font-semibold text-white no-underline"
          >
            Upgrade for Deeper Analytics
          </Link>
        )}
      </div>

      {/* Basic Summary (all plans) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-zinc-200 p-5">
          <div className="text-xs font-semibold text-zinc-500">Total Supply Value</div>
          <div className="mt-2 text-2xl font-extrabold text-zinc-950">
            ₹{(kpis.totalOrderRevenue || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-zinc-200 p-5">
          <div className="text-xs font-semibold text-zinc-500">Approved Catalogue</div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-600">
            {kpis.approvedProducts || 0} / {kpis.totalProducts || 0}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-zinc-200 p-5">
          <div className="text-xs font-semibold text-zinc-500">Fulfilment Volume</div>
          <div className="mt-2 text-2xl font-extrabold text-zinc-950">
            {kpis.totalOrders || 0} Orders
          </div>
        </div>
      </div>

      {/* Growth+ Advanced Analytics */}
      {tier === 'advanced' || tier === 'detailed' ? (
        <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-950">
            <BarChart3 className="h-4 w-4" />
            <span>Product Performance &amp; Weekly Supply Breakdown</span>
          </div>
          <p className="text-xs text-zinc-600 m-0">
            Your Growth/Premium plan unlocks SKU-level supply velocity, low-stock turnover alerts ({kpis.lowStockCount || 0} SKUs), and weekly procurement summaries.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-8 text-center space-y-3">
          <Lock className="h-6 w-6 text-zinc-400 mx-auto" />
          <h3 className="text-base font-bold text-zinc-900 m-0">
            Advanced Product Performance Reports
          </h3>
          <p className="text-xs text-zinc-500 m-0">
            Upgrade to Growth or Premium for weekly supply reports and product performance analytics.
          </p>
        </div>
      )}

      {/* Premium Detailed Procurement Analytics */}
      {tier === 'detailed' ? (
        <div className="rounded-3xl bg-gradient-to-br from-[#172554] via-[#2746c9] to-[#4361EE] text-white border border-blue-500/30 p-6 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
            Premium Exclusive
          </span>
          <h3 className="text-base font-bold m-0">Detailed Procurement &amp; API Insights</h3>
          <p className="text-xs text-blue-100/90 m-0">
            Full procurement demand forecasting and optional API integration ({entitlements?.apiIntegration}) enabled for your account.
          </p>
        </div>
      ) : null}
    </div>
  )
}

export default function VendorAnalyticsPage() {
  return (
    <VendorShell>
      {({ entitlements }) => <AnalyticsContent entitlements={entitlements} />}
    </VendorShell>
  )
}
