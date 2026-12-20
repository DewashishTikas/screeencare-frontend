'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Package,
  Boxes,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Loader2,
} from 'lucide-react'
import VendorShell from '../_components/VendorShell'
import { vendorFetch } from '../../_lib/vendorApi'
import { vendorPath } from '../../_lib/vendorRouting'

function OverviewContent({ entitlements, subscription }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    vendorFetch('/api/vendor/dashboard/overview')
      .then((res) => {
        if (active) setData(res)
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

  const kpis = data?.kpis || {}
  const used = kpis.productCount || 0
  const limit = kpis.productLimit || entitlements?.productLimit || 50
  const usagePct = Math.min(100, Math.round((used / Math.max(1, limit)) * 100))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-zinc-950 m-0">
            Supplier Overview
          </h1>
          <p className="text-sm text-zinc-500 mt-1 mb-0">
            {entitlements?.name} Plan entitlements • {entitlements?.supplyReports} reports • {entitlements?.supportTier} support
          </p>
        </div>
        <Link
          href={vendorPath('/products?add=1')}
          className="inline-flex items-center gap-2 rounded-full bg-[#4361EE] px-5 py-2.5 text-xs font-semibold text-white no-underline hover:bg-[#3451de] shrink-0"
        >
          <span>Add Product</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {kpis.isOverLimit && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>Over Plan Limit:</strong> You currently have {used}/{limit} active listings after a plan change. New listings are paused until usage is within {limit} or you upgrade.
            </span>
          </div>
          <Link
            href={vendorPath('/change-plan')}
            className="rounded-full bg-amber-900 px-4 py-1.5 text-xs font-semibold text-white no-underline shrink-0"
          >
            Upgrade Plan
          </Link>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>Product Listings</span>
            <Package className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-extrabold text-zinc-950">
            {used} <span className="text-sm font-medium text-zinc-400">/ {limit}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
            <div className="h-full bg-[#4361EE]" style={{ width: `${usagePct}%` }} />
          </div>
          <div className="text-[11px] text-zinc-500">
            Approved: {kpis.approvedProducts || 0} • Pending: {kpis.pendingProducts || 0} • Rejected: {kpis.rejectedProducts || 0}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>Available Inventory</span>
            <Boxes className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-extrabold text-zinc-950">
            {(kpis.totalStockUnits || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-amber-600 font-semibold">
            {kpis.lowStockCount || 0} low-stock SKU(s)
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>Incoming Supply Orders</span>
            <ShoppingBag className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-extrabold text-zinc-950">
            {kpis.pendingOrdersCount || 0}
          </div>
          <div className="text-xs text-zinc-500">
            {kpis.totalOrders || 0} total supply orders
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>Supply Performance</span>
            <TrendingUp className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-extrabold text-zinc-950">
            ₹{(kpis.totalOrderRevenue || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-zinc-500">
            Renewal:{' '}
            {subscription?.currentPeriodEnd
              ? new Date(subscription.currentPeriodEnd).toLocaleDateString('en-IN')
              : 'Active'}
          </div>
        </div>
      </div>

      {/* Plan-Based Dynamic Capabilities */}
      <div className="rounded-3xl bg-gradient-to-br from-[#172554] via-[#2746c9] to-[#4361EE] text-white p-6 sm:p-8 border border-blue-500/30 shadow-md space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-100" />
            <h2 className="text-lg font-bold m-0">
              Active {entitlements?.name} Plan Capabilities
            </h2>
          </div>
          <Link
            href={vendorPath('/change-plan')}
            className="rounded-full bg-white text-[#4361EE] px-4 py-1.5 text-xs font-bold no-underline hover:bg-blue-50"
          >
            Manage / Upgrade Plan
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-1">
            <span className="text-blue-100 block">Listing &amp; Media Quota</span>
            <strong className="text-sm text-white">
              {limit} Products • {entitlements?.imagesPerProduct} Images/product
            </strong>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-1">
            <span className="text-blue-100 block">Inventory &amp; Approval</span>
            <strong className="text-sm text-white capitalize">
              {entitlements?.inventoryTier} Inventory • {entitlements?.priorityApproval ? 'Priority' : 'Standard'} Approval
            </strong>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-1">
            <span className="text-blue-100 block">Analytics &amp; Reports</span>
            <strong className="text-sm text-white capitalize">
              {entitlements?.analyticsTier} Analytics • {entitlements?.supplyReports}
            </strong>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-1">
            <span className="text-blue-100 block">Support &amp; Account Mgr</span>
            <strong className="text-sm text-white">
              {entitlements?.supportTier} Support • {entitlements?.accountManager ? 'Dedicated Manager' : 'Shared Desk'}
            </strong>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function VendorDashboardPage() {
  return (
    <VendorShell>
      {({ entitlements, subscription }) => (
        <OverviewContent entitlements={entitlements} subscription={subscription} />
      )}
    </VendorShell>
  )
}
