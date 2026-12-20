'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, AlertCircle, Loader2, Lock } from 'lucide-react'
import { useAuth } from '../../_context/AuthContext'
import { vendorFetch } from '../../_lib/vendorApi'
import { vendorPath } from '../../_lib/vendorRouting'
import { getGstBreakdown } from '../../_lib/vendorEntitlements'
import { VENDOR_PLANS } from '../../_lib/pricingConfig'
import { loadRazorpayScript } from '../../_lib/razorpay'
import BillingToggle from '../../pricing/_components/BillingToggle'
import PricingCard from '../../pricing/_components/PricingCard'
import SubscriptionComparisonSection from '../../pricing/_components/SubscriptionComparisonSection'
import EnterpriseEnquiryModal from '../../pricing/_components/EnterpriseEnquiryModal'
import VendorOnboardingProgress from '../_components/VendorOnboardingProgress'

export default function VendorSubscriptionPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()

  const [billingCycle, setBillingCycle] = useState('monthly')
  const [selectedSlug, setSelectedSlug] = useState('growth')
  const [plans] = useState(VENDOR_PLANS)
  const [loading, setLoading] = useState(true)
  const [processingSlug, setProcessingSlug] = useState('')
  const [error, setError] = useState('')
  const [vendor, setVendor] = useState(null)
  const [currentSub, setCurrentSub] = useState(null)
  const [contactSalesOpen, setContactSalesOpen] = useState(false)

  useEffect(() => {
    try {
      const savedPlan = localStorage.getItem('apexguard_selected_vendor_plan')
      const savedCycle = localStorage.getItem('apexguard_selected_billing')
      if (savedPlan && ['starter', 'growth', 'premium'].includes(savedPlan)) {
        setSelectedSlug(savedPlan)
      }
      if (savedCycle === 'monthly' || savedCycle === 'yearly') {
        setBillingCycle(savedCycle)
      }
    } catch {}
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.replace(vendorPath('/login'))
      return
    }

    let active = true
    vendorFetch('/api/vendor/onboarding-state')
      .then((res) => {
        if (!active) return
        if (!res.vendor || res.nextStep === 'BUSINESS_DETAILS') {
          router.replace(vendorPath('/business-details'))
          return
        }
        if (res.nextStep === 'VERIFICATION') {
          router.replace(vendorPath('/verification'))
          return
        }
        setVendor(res.vendor)
        setCurrentSub(res.subscription)
      })
      .catch(() => {
        if (active) setError('Failed to load vendor verification state.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authLoading, user, router])

  const selectedPlanObj =
    plans.find((p) => p.slug === selectedSlug) || plans[1] || plans[0]
  const basePrice =
    billingCycle === 'yearly'
      ? selectedPlanObj.yearlyPrice
      : selectedPlanObj.monthlyPrice
  const breakdown = getGstBreakdown(basePrice)

  const handleSubscribe = async (plan) => {
    const slug = plan.slug || plan.id
    setSelectedSlug(slug)
    setError('')
    setProcessingSlug(slug)

    try {
      const orderData = await vendorFetch('/api/vendor/subscription/create', {
        method: 'POST',
        body: JSON.stringify({ planSlug: slug, billingCycle }),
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
        description: `${plan.displayName} Plan (${billingCycle})`,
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
            setProcessingSlug('')
          }
        },
        modal: {
          ondismiss: () => setProcessingSlug(''),
        },
        theme: { color: '#111317' },
      }

      const rzp = new window.Razorpay(options)
      rzp.open()
    } catch (err) {
      setError(err.message || 'Could not initiate subscription payment.')
      setProcessingSlug('')
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f5f7]">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
      </div>
    )
  }

  const activePlanSlug =
    vendor?.subscriptionStatus === 'active' ? vendor?.subscriptionPlan : ''

  return (
    <div className="min-h-screen bg-[#f4f5f7] py-10 px-4 sm:px-6 font-sans">
      <div className="max-w-[1160px] mx-auto space-y-10">
        <VendorOnboardingProgress currentStep={4} />

        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Verified Supplier: {vendor?.businessName}
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight m-0">
            Choose Your Supplier Subscription
          </h1>
          <p className="text-sm text-zinc-600 m-0">
            Select a plan to unlock catalogue capacity, analytics, and supply order tools.
          </p>
          <div className="pt-2">
            <BillingToggle billingCycle={billingCycle} onChange={setBillingCycle} />
          </div>
        </div>

        {error && (
          <div className="max-w-2xl mx-auto flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 3 Plan Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan, idx) => {
            const isCurrent =
              activePlanSlug === plan.slug && currentSub?.billingCycle === billingCycle
            const customPlan = {
              ...plan,
              ctaLabel: isCurrent
                ? 'Current Plan'
                : activePlanSlug
                  ? 'Switch Plan'
                  : 'Buy Now',
            }
            return (
              <div
                key={plan.id}
                onClick={() => setSelectedSlug(plan.slug)}
                className={`relative h-full flex flex-col rounded-3xl transition-all ${
                  selectedSlug === plan.slug ? 'ring-2 ring-[#4361EE] ring-offset-2' : ''
                }`}
              >
                {processingSlug === plan.slug && (
                  <div className="absolute inset-0 z-20 rounded-3xl bg-white/75 backdrop-blur-xs flex items-center justify-center">
                    <div className="flex items-center gap-2 rounded-full bg-[#4361EE] px-4 py-2 text-xs font-semibold text-white">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Processing...</span>
                    </div>
                  </div>
                )}
                <PricingCard
                  plan={customPlan}
                  billingCycle={billingCycle}
                  index={idx}
                  isAuthenticated={true}
                  onSelectPlan={() => !isCurrent && handleSubscribe(plan)}
                  onOpenEnterpriseModal={() => setContactSalesOpen(true)}
                />
              </div>
            )
          })}
        </div>

        {/* GST & Final Payable Breakdown */}
        <div className="max-w-xl mx-auto rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-500">
            <span>Selected Plan Summary</span>
            <span>{selectedPlanObj.displayName} ({billingCycle})</span>
          </div>
          <div className="space-y-1.5 text-sm text-zinc-700 border-t border-zinc-100 pt-3">
            <div className="flex justify-between">
              <span>Subscription Base Price</span>
              <span>₹{breakdown.baseAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-zinc-500">
              <span>GST (18%)</span>
              <span>₹{breakdown.gstAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-zinc-950 border-t border-zinc-100 pt-2">
              <span>Final Payable Amount</span>
              <span>₹{breakdown.totalAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>
          <button
            type="button"
            disabled={Boolean(processingSlug)}
            onClick={() => handleSubscribe(selectedPlanObj)}
            className="w-full rounded-full bg-[#4361EE] py-3 text-sm font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer"
          >
            Pay ₹{breakdown.totalAmount.toLocaleString('en-IN')} &amp; Activate {selectedPlanObj.displayName}
          </button>
          <p className="text-center text-[11px] text-zinc-400 flex items-center justify-center gap-1 m-0">
            <Lock className="h-3 w-3" />
            Prices verified server-side. Secured by Razorpay.
          </p>
        </div>

        <SubscriptionComparisonSection onOpenContactSales={() => setContactSalesOpen(true)} />
      </div>

      <EnterpriseEnquiryModal
        isOpen={contactSalesOpen}
        onClose={() => setContactSalesOpen(false)}
        billingCycle={billingCycle}
      />
    </div>
  )
}
