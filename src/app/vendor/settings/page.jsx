'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
  User,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import VendorShell from '../_components/VendorShell'
import { vendorFetch } from '../../_lib/vendorApi'
import { vendorPath } from '../../_lib/vendorRouting'
import { VERIFICATION_STATUS_META } from '../../_lib/vendorEntitlements'

function SettingsContent({ vendor }) {
  const [data, setData] = useState(null)
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const showToast = (type, message) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4000)
  }

  useEffect(() => {
    let active = true
    Promise.all([
      vendorFetch('/api/vendor/subscription/current'),
      vendorFetch('/api/vendor/subscription/history'),
    ])
      .then(([currRes, histRes]) => {
        if (!active) return
        setData(currRes)
        setPayments(histRes.payments || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleCancel = async () => {
    try {
      const res = await vendorFetch('/api/vendor/subscription/cancel', {
        method: 'POST',
      })
      setData((prev) => (prev ? { ...prev, subscription: res.subscription } : prev))
      showToast('success', res.message || 'Auto-renewal cancelled.')
    } catch (err) {
      showToast('error', err.message || 'Could not cancel subscription')
    }
  }

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#4361EE]" />
      </div>
    )
  }

  const profile = data?.vendor || vendor
  const sub = data?.subscription
  const ent = data?.entitlements
  const used = data?.usedListings || 0
  const limit = ent?.productLimit || 50
  const verMeta =
    VERIFICATION_STATUS_META[profile?.verificationStatus || 'APPROVED'] ||
    VERIFICATION_STATUS_META.APPROVED

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-zinc-950 m-0">
          Profile &amp; Subscription Billing
        </h1>
        <p className="text-sm text-zinc-500 mt-1 mb-0">
          View your verified business details, active supplier plan, and payment history.
        </p>
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Business Details & Profile Information */}
      <div className="rounded-3xl bg-white border border-zinc-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-4">
          <div className="flex items-center gap-3.5">
            {profile?.businessLogo ? (
              <img
                src={profile.businessLogo}
                alt={profile.businessName}
                className="h-14 w-14 rounded-2xl object-cover border border-zinc-200 bg-white"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#4361EE]">
                <Building2 className="h-6 w-6" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-zinc-950 m-0">
                  {profile?.businessName || 'Business Profile'}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${verMeta.badgeClass}`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  {verMeta.label}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5 mb-0">
                {profile?.businessType || 'Supplier'}
              </p>
            </div>
          </div>

          <Link
            href={vendorPath('/business-details')}
            className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 no-underline hover:bg-zinc-50"
          >
            Edit Business Details
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1">
            <span className="text-zinc-400 flex items-center gap-1">
              <User className="h-3.5 w-3.5" /> Owner Name
            </span>
            <strong className="text-sm text-zinc-900 block">
              {profile?.ownerName || 'N/A'}
            </strong>
          </div>
          <div className="space-y-1">
            <span className="text-zinc-400 flex items-center gap-1">
              <Phone className="h-3.5 w-3.5" /> Contact Info
            </span>
            <strong className="text-sm text-zinc-900 block">
              {profile?.mobileNumber || 'N/A'}
            </strong>
            <span className="text-zinc-500 block">{profile?.businessEmail || ''}</span>
          </div>
          <div className="space-y-1">
            <span className="text-zinc-400 block">Tax &amp; Identity</span>
            <strong className="text-sm text-zinc-900 block">
              GSTIN: {profile?.gstNumber || 'N/A'}
            </strong>
            {profile?.panReference && (
              <span className="text-zinc-500 block">PAN: {profile.panReference}</span>
            )}
          </div>
          <div className="space-y-1 sm:col-span-2 lg:col-span-3">
            <span className="text-zinc-400 flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> Business Address
            </span>
            <strong className="text-sm text-zinc-900 block">
              {[profile?.shopAddress, profile?.city, profile?.state, profile?.pincode]
                .filter(Boolean)
                .join(', ') || 'N/A'}
            </strong>
          </div>
          {profile?.businessDescription && (
            <div className="space-y-1 sm:col-span-2 lg:col-span-3">
              <span className="text-zinc-400 block">Business Description</span>
              <p className="text-xs text-zinc-700 m-0 leading-relaxed">
                {profile.businessDescription}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Current Subscription Plan */}
      <div className="rounded-3xl bg-white border border-zinc-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
              <CreditCard className="h-4 w-4" />
              Current Plan
            </div>
            <h2 className="text-xl font-extrabold text-zinc-950 m-0 capitalize">
              {sub?.planId?.name || profile?.subscriptionPlan || 'Starter'} ({sub?.billingCycle || profile?.billingCycle || 'monthly'})
            </h2>
            <p className="text-xs text-zinc-500 m-0">
              Status:{' '}
              <strong className="uppercase text-emerald-700">
                {sub?.status || profile?.subscriptionStatus}
              </strong>
              {sub?.currentPeriodEnd
                ? ` • Valid until ${new Date(sub.currentPeriodEnd).toLocaleDateString('en-IN')}`
                : ''}
              {sub?.cancelAtPeriodEnd ? ' • Cancels at period end' : ''}
              {sub?.scheduledPlanSlug
                ? ` • Scheduled next: ${sub.scheduledPlanSlug.toUpperCase()} (${sub.scheduledBillingCycle})`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={vendorPath('/change-plan')}
              className="rounded-full bg-[#4361EE] px-5 py-2 text-xs font-semibold text-white no-underline hover:bg-[#3451de]"
            >
              Update / Change Plan
            </Link>
            {!sub?.cancelAtPeriodEnd && sub?.status === 'active' && (
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel Subscription
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-zinc-100 pt-4 text-xs">
          <div>
            <span className="text-zinc-400 block">Product Listing Usage</span>
            <strong className="text-sm text-zinc-950">
              {used} / {limit} used
            </strong>
          </div>
          <div>
            <span className="text-zinc-400 block">Images Per Product</span>
            <strong className="text-sm text-zinc-950">{ent?.imagesPerProduct || 5} max</strong>
          </div>
          <div>
            <span className="text-zinc-400 block">Last Amount Paid</span>
            <strong className="text-sm text-zinc-950">
              ₹{Number(profile?.subscriptionAmount || 0).toLocaleString('en-IN')}
            </strong>
          </div>
        </div>
      </div>

      {/* Payment History */}
      <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-4">
        <h2 className="text-base font-bold text-zinc-950 m-0">Payment History</h2>
        {payments.length === 0 ? (
          <p className="text-xs text-zinc-500 m-0">No subscription payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500 uppercase">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Payment Reference</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {payments.map((pay) => (
                  <tr key={pay._id}>
                    <td className="py-3 pr-4 text-zinc-700">
                      {new Date(pay.paidAt || pay.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 pr-4 font-mono text-zinc-600">{pay.razorpayPaymentId}</td>
                    <td className="py-3 pr-4 font-bold text-zinc-950">
                      ₹{Number(pay.amount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 uppercase font-bold text-emerald-700">{pay.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default function VendorSettingsPage() {
  return (
    <VendorShell>{({ vendor }) => <SettingsContent vendor={vendor} />}</VendorShell>
  )
}
