'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, AlertCircle, Loader2, Lock } from 'lucide-react'
import { useAuth } from '../../_context/AuthContext'
import BillingToggle from '../../pricing/_components/BillingToggle'
import PricingCard from '../../pricing/_components/PricingCard'
import EnterpriseEnquiryModal from '../../pricing/_components/EnterpriseEnquiryModal'
import SubscriptionComparisonSection from '../../pricing/_components/SubscriptionComparisonSection'
import { VENDOR_PLANS } from '../../_lib/pricingConfig'
import { loadRazorpayScript } from '../../_lib/razorpay'
import { trackGAEvent } from '../../_lib/analytics'
import { vendorPath } from '../../_lib/vendorRouting'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

export default function VendorSubscriptionPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()

  const [billingCycle, setBillingCycle] = useState('monthly')
  const [plans, setPlans] = useState(VENDOR_PLANS)
  const [loading, setLoading] = useState(true)
  const [processingPlan, setProcessingPlan] = useState('')
  const [error, setError] = useState('')
  const [statusNotice, setStatusNotice] = useState('')
  const [awaitingActivation, setAwaitingActivation] = useState(false)
  const [profile, setProfile] = useState(null)

  const redirectToDashboard = () => {
    const target = vendorPath('/dashboard')
    if (typeof window !== 'undefined') {
      window.location.assign(target)
    } else {
      router.replace(target)
    }
  }

  useEffect(() => {
    if (!awaitingActivation) return
    let active = true
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/business/vendor-status`, {
          credentials: 'include',
        })
        const json = await res.json().catch(() => ({}))
        if (active && json?.profile?.subscriptionStatus === 'active') {
          clearInterval(timer)
          redirectToDashboard()
        }
      } catch {}
    }, 2000)
    return () => {
      active = false
      clearInterval(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awaitingActivation])
  const [contactSalesOpen, setContactSalesOpen] = useState(false)

  useEffect(() => {
    try {
      const savedCycle = localStorage.getItem('apexguard_selected_billing')
      if (savedCycle === 'yearly' || savedCycle === 'monthly') {
        setBillingCycle(savedCycle)
      }
    } catch {}
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.replace(`/login?redirect=${encodeURIComponent(vendorPath('/subscribe'))}`)
      return
    }

    let active = true
    ;(async () => {
      try {
        const [statusRes, plansRes] = await Promise.all([
          fetch(`${BACKEND_URL}/business/vendor-status`, { credentials: 'include' }),
          fetch(`${BACKEND_URL}/subscriptions/plans`),
        ])
        const statusJson = await statusRes.json().catch(() => ({}))
        const plansJson = await plansRes.json().catch(() => ({}))
        if (!active) return

        if (Array.isArray(plansJson?.plans) && plansJson.plans.length > 0) {
          setPlans(
            plansJson.plans.map((p) => ({
              id: p.slug,
              slug: p.slug,
              eyebrow: p.eyebrow || '',
              name: String(p.name || p.slug).toUpperCase(),
              displayName: p.name,
              description: p.description,
              monthlyPrice: p.monthlyPrice,
              yearlyPrice: p.yearlyPrice,
              popular: p.slug === 'growth',
              popularLabel: p.eyebrow || 'Recommended',
              ctaLabel: 'Buy Now',
              subNote: 'Proposed launch price • GST extra',
              features: p.featureList || [],
            }))
          )
        }

        const p = statusJson?.profile
        if (!p) {
          router.replace(vendorPath('/register'))
          return
        }
        if (p.verificationStatus !== 'approved') {
          router.replace(vendorPath('/'))
          return
        }
        if (p.subscriptionStatus === 'active') {
          router.replace(vendorPath('/dashboard'))
          return
        }
        setProfile(p)
      } catch {
        setError('Unable to load subscription plans or vendor approval status.')
      } finally {
        if (active) setLoading(false)
      }
    })()

    return () => {
      active = false
    }
  }, [authLoading, user, router])

  const handleActivatePlan = async (plan) => {
    setError('')
    setStatusNotice('')
    const slug = plan.slug || plan.id
    setProcessingPlan(slug)

    try {
      const initRes = await fetch(`${BACKEND_URL}/subscriptions/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ planSlug: slug, billingCycle }),
      })
      const orderData = await initRes.json().catch(() => ({}))
      if (!initRes.ok) {
        throw new Error(orderData.error || 'Failed to initiate subscription payment.')
      }

      if (orderData.isMock) {
        const verifyRes = await fetch(`${BACKEND_URL}/subscriptions/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            subscriptionId: orderData.subscriptionId,
            razorpay_order_id: orderData.orderId,
            razorpay_payment_id: `pay_mock_${Date.now()}`,
            razorpay_signature: 'mock_signature',
          }),
        })
        const verifyJson = await verifyRes.json().catch(() => ({}))
        if (!verifyRes.ok) {
          throw new Error(verifyJson.error || 'Subscription verification failed.')
        }
        trackGAEvent('vendor_subscription_payment_done', {
          subscription_id: orderData.subscriptionId,
          plan_slug: slug,
          plan_name: plan.displayName || plan.name,
          billing_cycle: billingCycle,
          value: billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice,
          currency: 'INR',
          payment_type: 'mock',
        })
        redirectToDashboard()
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
          name: profile?.ownerName || profile?.contactPerson || user?.name || '',
          email: profile?.businessEmail || user?.email || '',
          contact: profile?.mobileNumber || user?.phone || '',
        },
        handler: async (response) => {
          try {
            const verifyRes = await fetch(`${BACKEND_URL}/subscriptions/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({
                subscriptionId: orderData.subscriptionId,
                ...response,
              }),
            })
            const verifyJson = await verifyRes.json().catch(() => ({}))
            if (!verifyRes.ok) {
              setError(verifyJson.error || 'Payment verification failed.')
              setProcessingPlan('')
              return
            }
            trackGAEvent('vendor_subscription_payment_done', {
              subscription_id: orderData.subscriptionId,
              payment_id: response?.razorpay_payment_id,
              plan_slug: slug,
              plan_name: plan.displayName || plan.name,
              billing_cycle: billingCycle,
              value: orderData.amountInPaise ? orderData.amountInPaise / 100 : (billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice),
              currency: orderData.currency || 'INR',
              payment_type: 'razorpay',
            })
            setStatusNotice('Subscription activated! Redirecting to your Vendor Dashboard...')
            redirectToDashboard()
          } catch {
            setError('Failed to verify subscription payment.')
            setProcessingPlan('')
          }
        },
        modal: {
          ondismiss: () => {
            trackGAEvent('vendor_subscription_payment_cancelled', {
              subscription_id: orderData.subscriptionId,
              plan_slug: slug,
              plan_name: plan.displayName || plan.name,
              billing_cycle: billingCycle,
              value: orderData.amountInPaise ? orderData.amountInPaise / 100 : (billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice),
              currency: orderData.currency || 'INR',
              payment_type: 'razorpay',
              reason: 'User dismissed Razorpay modal',
            })
            setProcessingPlan('')
          },
        },
        theme: { color: '#111317' },
      }

      const rzp = new window.Razorpay(options)
      rzp.open()
    } catch (err) {
      setError(err.message || 'Subscription checkout failed.')
      setProcessingPlan('')
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#f4f5f7]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-zinc-600">
          <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
          <span>Loading supplier subscription plans...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7] py-12 px-4 sm:px-6 font-sans">
      <div className="max-w-[1140px] mx-auto space-y-12">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white border border-zinc-200/90 px-5 py-3.5 text-xs font-semibold text-zinc-500">
          <span className="text-emerald-600">1. Account ✓</span>
          <span className="text-emerald-600">2. Registration ✓</span>
          <span className="text-emerald-600">3. Admin Approved ✓</span>
          <span className="text-zinc-950 font-bold">4. Select Subscription</span>
          <span>5. Vendor Dashboard</span>
        </div>

        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Business Approved: {profile?.businessName || profile?.shopName}
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight m-0">
            Grow your supply business with ApexGuard.
          </h1>
          <p className="text-sm text-zinc-600 m-0">
            Choose a supplier plan to unlock catalogue listings, analytics, and procurement tools.
          </p>
          <div className="pt-2">
            <BillingToggle billingCycle={billingCycle} onChange={setBillingCycle} />
          </div>
        </div>

        {error && (
          <div className="max-w-2xl mx-auto flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {statusNotice && (
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => router.replace(vendorPath('/'))}
              className="rounded-full bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white border-none cursor-pointer"
            >
              Check Status
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan, idx) => (
            <div key={plan.id} className="relative h-full flex flex-col">
              {processingPlan === (plan.slug || plan.id) && (
                <div className="absolute inset-0 z-20 rounded-3xl bg-white/75 backdrop-blur-xs flex items-center justify-center">
                  <div className="flex items-center gap-2 rounded-full bg-[#111317] px-4 py-2 text-xs font-semibold text-white">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing...</span>
                  </div>
                </div>
              )}
              <PricingCard
                plan={plan}
                billingCycle={billingCycle}
                index={idx}
                isAuthenticated={true}
                onSelectPlan={handleActivatePlan}
                onOpenEnterpriseModal={() => setContactSalesOpen(true)}
              />
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-zinc-500 flex items-center justify-center gap-1.5">
          <Lock className="h-3.5 w-3.5" />
          Secured by Razorpay. Plan pricing is verified on our server; GST handled separately.
        </p>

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
