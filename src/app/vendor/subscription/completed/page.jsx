'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import { useAuth } from '../../../_context/AuthContext'
import { vendorFetch } from '../../../_lib/vendorApi'
import { vendorPath } from '../../../_lib/vendorRouting'
import VendorOnboardingProgress from '../../_components/VendorOnboardingProgress'

export default function VendorSubscriptionCompletedPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const fetchCurrentStatus = useCallback(async () => {
    setError('')
    try {
      const res = await vendorFetch('/api/vendor/subscription/current')
      setData(res)
    } catch (err) {
      setError(err.message || 'Unable to verify subscription status.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.replace(vendorPath('/login'))
      return
    }
    fetchCurrentStatus()
  }, [authLoading, user, router, fetchCurrentStatus])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f5f7]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-zinc-600">
          <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
          <span>Verifying subscription status with server...</span>
        </div>
      </div>
    )
  }

  const subscription = data?.subscription
  const payment = data?.latestPayment
  const vendor = data?.vendor
  const isActive =
    subscription?.status === 'active' || vendor?.subscriptionStatus === 'active'
  const isFailed =
    subscription?.status === 'past_due' ||
    subscription?.status === 'expired' ||
    payment?.status === 'failed'

  return (
    <div className="min-h-screen bg-[#f4f5f7] py-10 px-4 sm:px-6 font-sans">
      <div className="max-w-2xl mx-auto space-y-6">
        <VendorOnboardingProgress currentStep={isActive ? 5 : 4} />

        <div className="rounded-3xl bg-white border border-zinc-200 p-7 sm:p-10 shadow-sm space-y-6">
          {error ? (
            <div className="space-y-4 text-center">
              <AlertCircle className="h-10 w-10 text-rose-600 mx-auto" />
              <h1 className="text-xl font-bold text-zinc-900 m-0">Status Check Failed</h1>
              <p className="text-sm text-zinc-600 m-0">{error}</p>
              <button
                type="button"
                onClick={fetchCurrentStatus}
                className="inline-flex items-center gap-2 rounded-full bg-[#111317] px-6 py-2.5 text-xs font-semibold text-white border-none cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Verification
              </button>
            </div>
          ) : isActive ? (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Subscription Active
                  </span>
                  <h1 className="text-2xl font-extrabold text-zinc-950 m-0">
                    Payment Confirmed
                  </h1>
                </div>
              </div>

              <div className="rounded-2xl bg-zinc-50 border border-zinc-200/80 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-zinc-400 block">Selected Plan</span>
                  <strong className="text-sm text-zinc-950 capitalize">
                    {subscription?.planId?.name || subscription?.planSlug || vendor?.subscriptionPlan}
                  </strong>
                </div>
                <div>
                  <span className="text-zinc-400 block">Billing Cycle</span>
                  <strong className="text-sm text-zinc-950 capitalize">
                    {subscription?.billingCycle || vendor?.billingCycle}
                  </strong>
                </div>
                <div>
                  <span className="text-zinc-400 block">Payment Amount</span>
                  <strong className="text-sm text-zinc-950">
                    ₹{Number(payment?.amount || vendor?.subscriptionAmount || 0).toLocaleString('en-IN')}
                  </strong>
                </div>
                <div>
                  <span className="text-zinc-400 block">Transaction Reference</span>
                  <strong className="text-xs font-mono text-zinc-900">
                    {payment?.razorpayPaymentId || vendor?.subscriptionPaymentId || 'Verified'}
                  </strong>
                </div>
                <div>
                  <span className="text-zinc-400 block">Subscription Status</span>
                  <strong className="text-emerald-700 uppercase">
                    {subscription?.status || 'active'}
                  </strong>
                </div>
                <div>
                  <span className="text-zinc-400 block">Start &amp; Next Billing Date</span>
                  <strong className="text-zinc-900">
                    {subscription?.currentPeriodStart
                      ? new Date(subscription.currentPeriodStart).toLocaleDateString('en-IN')
                      : 'Today'}{' '}
                    →{' '}
                    {subscription?.currentPeriodEnd
                      ? new Date(subscription.currentPeriodEnd).toLocaleDateString('en-IN')
                      : 'Auto-renews'}
                  </strong>
                </div>
              </div>

              <Link
                href={vendorPath('/dashboard')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#4361EE] py-3.5 px-6 text-sm font-semibold text-white hover:bg-[#3451de] no-underline shadow-sm"
              >
                <span>Go to Vendor Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : isFailed ? (
            <div className="space-y-4 text-center">
              <AlertCircle className="h-10 w-10 text-rose-600 mx-auto" />
              <h1 className="text-xl font-bold text-zinc-900 m-0">Payment Not Completed</h1>
              <p className="text-sm text-zinc-600 m-0">
                Your subscription payment failed or expired. Please retry checkout to activate your Vendor Dashboard.
              </p>
              <Link
                href={vendorPath('/subscription')}
                className="inline-flex items-center gap-2 rounded-full bg-[#4361EE] hover:bg-[#3451de] px-6 py-3 text-xs font-semibold text-white no-underline"
              >
                Retry Payment
              </Link>
            </div>
          ) : (
            <div className="space-y-4 text-center">
              <Clock className="h-10 w-10 text-amber-600 mx-auto" />
              <h1 className="text-xl font-bold text-zinc-900 m-0">Payment Processing</h1>
              <p className="text-sm text-zinc-600 m-0">
                Your subscription status is currently <strong>{subscription?.status || 'pending'}</strong>. Click below to refresh once payment settles.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={fetchCurrentStatus}
                  className="inline-flex items-center gap-2 rounded-full bg-[#4361EE] hover:bg-[#3451de] px-5 py-2.5 text-xs font-semibold text-white border-none cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh Status
                </button>
                <Link
                  href={vendorPath('/subscription')}
                  className="rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-xs font-semibold text-zinc-700 no-underline"
                >
                  Back to Plans
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
