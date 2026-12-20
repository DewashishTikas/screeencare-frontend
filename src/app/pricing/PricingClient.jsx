'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { useAuth } from '../_context/AuthContext'
import Footer from '../_components/Footer'
import BillingToggle from './_components/BillingToggle'
import PricingCard from './_components/PricingCard'
import EnterpriseEnquiryModal from './_components/EnterpriseEnquiryModal'
import SubscriptionComparisonSection from './_components/SubscriptionComparisonSection'
import { VENDOR_PLANS } from '../_lib/pricingConfig'
import { getVendorPortalUrl } from '../_lib/vendorRouting'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

export default function PricingClient() {
  const router = useRouter()
  const { user } = useAuth()
  const [billingCycle, setBillingCycle] = useState('monthly')
  const [plans, setPlans] = useState(VENDOR_PLANS)
  const [contactSalesOpen, setContactSalesOpen] = useState(false)

  useEffect(() => {
    let active = true
    fetch(`${BACKEND_URL}/subscriptions/plans`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !Array.isArray(json?.plans) || json.plans.length === 0) return
        setPlans(
          json.plans.map((p) => ({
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
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const handleSelectPlan = (plan) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('screencare_order_type', 'business')
      localStorage.setItem('apexguard_selected_vendor_plan', plan.slug || plan.id)
      localStorage.setItem('apexguard_selected_billing', billingCycle)
    }
    if (user) {
      window.location.href = getVendorPortalUrl('/')
    } else {
      router.push('/signup?redirect=vendor')
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-zinc-900 flex flex-col font-sans">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#f8f9fa] to-[#f4f5f7] border-b border-zinc-200/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(17,19,23,0.05),transparent_70%)]"
        />
        <div className="relative max-w-[1180px] mx-auto px-5 sm:px-6 pt-14 pb-12 sm:pt-20 sm:pb-16 text-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl mx-auto space-y-5"
          >
            <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-700 shadow-2xs">
              ApexGuard Supplier Subscriptions
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-950 leading-[1.12] m-0">
              Grow your supply business with ApexGuard.
            </h1>

            <p className="text-sm sm:text-base text-zinc-600 max-w-2xl mx-auto leading-relaxed m-0">
              Unlock supplier catalogue capacity, priority product approvals, supply analytics, and dedicated support. Platform subscriptions are separate from wholesale procurement pricing.
            </p>

            <div className="pt-3">
              <BillingToggle billingCycle={billingCycle} onChange={setBillingCycle} />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Pricing Cards & Comparison */}
      <main className="flex-1 max-w-[1180px] w-full mx-auto px-5 sm:px-6 py-12 sm:py-16 space-y-16">
        <section aria-label="Supplier subscription plans">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan, index) => (
              <PricingCard
                key={plan.id}
                plan={plan}
                billingCycle={billingCycle}
                index={index}
                isAuthenticated={Boolean(user)}
                onSelectPlan={handleSelectPlan}
                onOpenEnterpriseModal={() => setContactSalesOpen(true)}
              />
            ))}
          </div>
          <p className="mt-5 text-center text-xs text-zinc-500">
            Already registered as a supplier?{' '}
            <button
              type="button"
              onClick={() => router.push('/login?redirect=vendor')}
              className="font-semibold text-zinc-900 underline bg-transparent border-none cursor-pointer p-0"
            >
              Sign in to your vendor account
            </button>
          </p>
        </section>

        <SubscriptionComparisonSection onOpenContactSales={() => setContactSalesOpen(true)} />
      </main>

      <Footer />

      <EnterpriseEnquiryModal
        isOpen={contactSalesOpen}
        onClose={() => setContactSalesOpen(false)}
        billingCycle={billingCycle}
      />
    </div>
  )
}
