'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Clock,
  Zap,
  Loader2,
  ArrowLeft,
} from 'lucide-react'
import VendorShell from '../_components/VendorShell'
import BillingToggle from '../../pricing/_components/BillingToggle'
import PricingCard from '../../pricing/_components/PricingCard'
import { VENDOR_PLANS } from '../../_lib/pricingConfig'
import { getGstBreakdown } from '../../_lib/vendorEntitlements'
import { vendorFetch } from '../../_lib/vendorApi'
import { vendorPath } from '../../_lib/vendorRouting'
import { loadRazorpayScript } from '../../_lib/razorpay'
import { useAuth } from '../../_context/AuthContext'

function ChangePlanContent({ vendor, subscription }) {
  const router = useRouter()
  const { user } = useAuth()

  const currentSlug = vendor?.subscriptionPlan || subscription?.planSlug || 'starter'
  const currentCycle = subscription?.billingCycle || vendor?.billingCycle || 'monthly'

  const [billingCycle, setBillingCycle] = useState(currentCycle)
  const [selectedSlug, setSelectedSlug] = useState(
    currentSlug === 'starter' ? 'growth' : currentSlug === 'growth' ? 'premium' : 'growth'
  )
  const [switchMode, setSwitchMode] = useState('immediate') // 'immediate' | 'at_period_end'
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [currentSub, setCurrentSub] = useState(subscription)

  useEffect(() => {
    setCurrentSub(subscription)
  }, [subscription])

  const selectedPlanObj =
    VENDOR_PLANS.find((p) => p.slug === selectedSlug) || VENDOR_PLANS[1]
  const basePrice =
    billingCycle === 'yearly'
      ? selectedPlanObj.yearlyPrice
      : selectedPlanObj.monthlyPrice
  const breakdown = getGstBreakdown(basePrice)

  const periodEndDate = currentSub?.currentPeriodEnd
    ? new Date(currentSub.currentPeriodEnd)
    : null
  const remainingDays = periodEndDate
    ? Math.max(0, Math.ceil((periodEndDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null

  const isSamePlanAndCycle =
    selectedSlug === currentSlug && billingCycle === currentCycle

  const handleConfirmChange = async () => {
    setError('')
    setSuccessMsg('')
    if (isSamePlanAndCycle) {
      setError('You are already on this plan and billing cycle. Select a different plan or cycle.')
      return
    }

    setProcessing(true)
    try {
      if (switchMode === 'at_period_end') {
        const res = await vendorFetch('/api/vendor/subscription/schedule-change', {
          method: 'POST',
          body: JSON.stringify({ planSlug: selectedSlug, billingCycle }),
        })
        setCurrentSub(res.subscription)
        setSuccessMsg(res.message || 'Plan change scheduled for the end of your current period.')
        setProcessing(false)
        return
      }

      // Immediate stop of old plan + Razorpay payment for new plan
      const orderData = await vendorFetch('/api/vendor/subscription/create', {
        method: 'POST',
        body: JSON.stringify({ planSlug: selectedSlug, billingCycle }),
      })

      if (orderData.isMock) {
        await vendorFetch('/api/vendor/subscription/verify', {
          method: 'POST',
          body: JSON.stringify({
            subscriptionId: orderData.subscriptionId,
            razorpay_order_id: orderData.orderId,
            razorpay_payment_id: `pay_mock_${Date.now()}`,
            razorpay_signature: 'mock_signature',
          }),
        })
        router.push(vendorPath('/subscription/completed'))
        return
      }

      const loaded = await loadRazorpayScript()
      if (!loaded || typeof window.Razorpay !== 'function') {
        throw new Error('Could not load Razorpay checkout. Please disable blockers and retry.')
      }

      const options = {
        key: orderData.keyId,
        name: 'ApexGuard Supplier',
        description: `Switch to ${selectedPlanObj.displayName} (${billingCycle})`,
        ...(orderData.razorpaySubscriptionId
          ? { subscription_id: orderData.razorpaySubscriptionId }
          : {
              amount: orderData.amountInPaise,
              currency: orderData.currency || 'INR',
              order_id: orderData.orderId,
            }),
        prefill: {
          name: vendor?.ownerName || user?.name || '',
          email: vendor?.businessEmail || user?.email || '',
          contact: vendor?.mobileNumber || user?.phone || '',
        },
        handler: async (response) => {
          try {
            await vendorFetch('/api/vendor/subscription/verify', {
              method: 'POST',
              body: JSON.stringify({
                subscriptionId: orderData.subscriptionId,
                ...response,
              }),
            })
            router.push(vendorPath('/subscription/completed'))
          } catch (err) {
            setError(err.message || 'Payment verification failed.')
            setProcessing(false)
          }
        },
        modal: {
          ondismiss: () => setProcessing(false),
        },
        theme: { color: '#4361EE' },
      }

      const rzp = new window.Razorpay(options)
      rzp.open()
    } catch (err) {
      setError(err.message || 'Failed to update plan.')
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={vendorPath('/settings')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4361EE] no-underline hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Profile &amp; Billing
          </Link>
          <h1 className="text-2xl font-extrabold text-zinc-950 m-0">
            Update or Change Subscription Plan
          </h1>
          <p className="text-sm text-zinc-500 mt-1 mb-0">
            Upgrade or downgrade your supplier plan and choose when the change takes effect.
          </p>
        </div>
      </div>

      {/* Current Plan Summary */}
      <div className="rounded-2xl bg-gradient-to-br from-[#172554] via-[#2746c9] to-[#4361EE] text-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
            Current Active Plan
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold m-0 capitalize">
            {currentSlug} Plan ({currentCycle})
          </h2>
          <p className="text-xs text-blue-100/90 m-0">
            {periodEndDate
              ? `Valid until ${periodEndDate.toLocaleDateString('en-IN')} (${remainingDays} day${remainingDays === 1 ? '' : 's'} remaining)`
              : 'Active billing period'}
          </p>
        </div>
        {currentSub?.scheduledPlanSlug && (
          <div className="rounded-xl bg-white/15 border border-white/20 px-4 py-2 text-xs">
            Scheduled next: <strong className="uppercase">{currentSub.scheduledPlanSlug}</strong> ({currentSub.scheduledBillingCycle})
          </div>
        )}
      </div>

      {/* Reminder: Immediate Stop vs Remaining Time */}
      <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm sm:text-base font-bold text-zinc-950 m-0">
              Reminder: Choose When to Switch Your Plan
            </h2>
            <p className="text-xs text-zinc-600 mt-0.5 mb-0">
              Decide whether to stop your current plan immediately and pay for the new plan now, or keep your current plan for the remaining time.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSwitchMode('immediate')}
            className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
              switchMode === 'immediate'
                ? 'border-[#4361EE] bg-white ring-2 ring-[#4361EE]/20'
                : 'border-zinc-200 bg-white/70 hover:bg-white'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold text-zinc-950">
              <Zap className="h-4 w-4 text-[#4361EE]" />
              <span>Stop Current Plan Immediately &amp; Buy New Plan</span>
            </div>
            <p className="text-xs text-zinc-500 mt-1.5 mb-0">
              Your current plan ends immediately upon payment and your new plan + limits activate right away.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSwitchMode('at_period_end')}
            className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
              switchMode === 'at_period_end'
                ? 'border-[#4361EE] bg-white ring-2 ring-[#4361EE]/20'
                : 'border-zinc-200 bg-white/70 hover:bg-white'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold text-zinc-950">
              <Clock className="h-4 w-4 text-amber-600" />
              <span>Keep Current Plan for Remaining Time</span>
            </div>
            <p className="text-xs text-zinc-500 mt-1.5 mb-0">
              Continue using {currentSlug.toUpperCase()} until{' '}
              {periodEndDate ? periodEndDate.toLocaleDateString('en-IN') : 'period end'}, then switch to the new plan.
            </p>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Billing Toggle & Plan Selection */}
      <div className="text-center">
        <BillingToggle billingCycle={billingCycle} onChange={setBillingCycle} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {VENDOR_PLANS.map((plan, idx) => {
          const isSelected = selectedSlug === plan.slug
          const isCurrent = plan.slug === currentSlug && billingCycle === currentCycle
          return (
            <div
              key={plan.id}
              onClick={() => setSelectedSlug(plan.slug)}
              className={`h-full flex flex-col rounded-3xl cursor-pointer transition-all ${
                isSelected ? 'ring-2 ring-[#4361EE] ring-offset-2' : ''
              }`}
            >
              <PricingCard
                plan={{
                  ...plan,
                  ctaLabel: isCurrent
                    ? 'Current Plan'
                    : isSelected
                      ? 'Selected'
                      : `Select ${plan.displayName}`,
                }}
                billingCycle={billingCycle}
                index={idx}
                isAuthenticated={true}
                onSelectPlan={() => setSelectedSlug(plan.slug)}
                onOpenEnterpriseModal={() => setSelectedSlug(plan.slug)}
              />
            </div>
          )
        })}
      </div>

      {/* Confirmation Footer */}
      <div className="max-w-xl mx-auto rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between text-xs font-bold uppercase text-zinc-500">
          <span>New Plan Summary</span>
          <span>
            {selectedPlanObj.displayName} ({billingCycle})
          </span>
        </div>

        {switchMode === 'immediate' ? (
          <div className="space-y-1.5 text-sm text-zinc-700 border-t border-zinc-100 pt-3">
            <div className="flex justify-between">
              <span>Base Price</span>
              <span>₹{breakdown.baseAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-zinc-500">
              <span>GST (18%)</span>
              <span>₹{breakdown.gstAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-zinc-950 border-t border-zinc-100 pt-2">
              <span>Payable Now (Stops Current Plan)</span>
              <span>₹{breakdown.totalAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-zinc-600 border-t border-zinc-100 pt-3 m-0">
            No payment is charged now. Your current <strong>{currentSlug.toUpperCase()}</strong> plan stays active for the remaining period, and{' '}
            <strong>{selectedPlanObj.displayName} ({billingCycle})</strong> is scheduled next.
          </p>
        )}

        <button
          type="button"
          disabled={processing || isSamePlanAndCycle}
          onClick={handleConfirmChange}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#4361EE] py-3.5 text-sm font-semibold text-white hover:bg-[#3451de] disabled:opacity-50 border-none cursor-pointer"
        >
          {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          <span>
            {isSamePlanAndCycle
              ? 'Already on This Plan'
              : switchMode === 'immediate'
                ? `Stop Current Plan & Pay ₹${breakdown.totalAmount.toLocaleString('en-IN')}`
                : `Keep Current Plan & Schedule ${selectedPlanObj.displayName}`}
          </span>
        </button>
      </div>
    </div>
  )
}

export default function VendorChangePlanPage() {
  return (
    <VendorShell>
      {({ vendor, subscription }) => (
        <ChangePlanContent vendor={vendor} subscription={subscription} />
      )}
    </VendorShell>
  )
}
