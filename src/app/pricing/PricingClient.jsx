'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import {
  ChevronDown,
  PackageCheck,
  Percent,
  Smartphone,
  Layers,
  Headphones,
} from 'lucide-react'
import { useAuth } from '../_context/AuthContext'
import Footer from '../_components/Footer'
import BillingToggle from './_components/BillingToggle'
import PricingCard from './_components/PricingCard'
import EnterpriseEnquiryModal from './_components/EnterpriseEnquiryModal'
import {
  VENDOR_PLANS,
  WHY_PARTNER_ITEMS,
  PRICING_FAQS,
} from '../_lib/pricingConfig'

const WHY_ICONS = {
  supply: PackageCheck,
  rates: Percent,
  models: Smartphone,
  ordering: Layers,
  support: Headphones,
}

export default function PricingClient() {
  const router = useRouter()
  const { user } = useAuth()
  const [billingCycle, setBillingCycle] = useState('monthly')
  const [enterpriseModalOpen, setEnterpriseModalOpen] = useState(false)
  const [openFaqId, setOpenFaqId] = useState(PRICING_FAQS[0]?.id || null)

  const handleSelectPlan = (plan) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('screencare_order_type', 'business')
      localStorage.setItem('apexguard_selected_vendor_plan', plan.id)
      localStorage.setItem('apexguard_selected_billing', billingCycle)
    }
    const target = `/business?plan=${encodeURIComponent(plan.id)}&billing=${encodeURIComponent(billingCycle)}`
    if (user) {
      router.push(target)
    } else {
      router.push(`/signup?redirect=${encodeURIComponent(target)}`)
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
              ApexGuard Business Partnerships
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-950 leading-[1.12] m-0">
              Choose the Right Partnership Plan for Your Business
            </h1>

            <p className="text-sm sm:text-base text-zinc-600 max-w-2xl mx-auto leading-relaxed m-0">
              Get access to exclusive wholesale pricing, bulk ordering benefits and dedicated business support with ApexGuard.
            </p>

            <div className="pt-3">
              <BillingToggle billingCycle={billingCycle} onChange={setBillingCycle} />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Pricing Cards */}
      <main className="flex-1 max-w-[1180px] w-full mx-auto px-5 sm:px-6 py-12 sm:py-16 space-y-20">
        <section aria-label="Vendor pricing plans">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {VENDOR_PLANS.map((plan, index) => (
              <PricingCard
                key={plan.id}
                plan={plan}
                billingCycle={billingCycle}
                index={index}
                isAuthenticated={Boolean(user)}
                onSelectPlan={handleSelectPlan}
                onOpenEnterpriseModal={() => setEnterpriseModalOpen(true)}
              />
            ))}
          </div>
          <p className="mt-5 text-center text-xs text-zinc-500">
            Already registered as a business partner?{' '}
            <button
              type="button"
              onClick={() => router.push('/login?redirect=/business')}
              className="font-semibold text-zinc-900 underline bg-transparent border-none cursor-pointer p-0"
            >
              Sign in to your vendor account
            </button>
          </p>
        </section>

        {/* Why Partner With ApexGuard? */}
        <section className="rounded-3xl bg-[#0e1014] text-white p-7 sm:p-12 border border-zinc-800 shadow-[0_20px_50px_rgba(14,16,20,0.18)] space-y-8">
          <div className="max-w-2xl space-y-2">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Built for Mobile Accessory Retailers
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white m-0">
              Why Partner With ApexGuard?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {WHY_PARTNER_ITEMS.map((item) => {
              const Icon = WHY_ICONS[item.id] || PackageCheck
              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[#161920] border border-zinc-800/90 p-5 space-y-2.5 hover:border-zinc-700 transition-colors"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-zinc-200">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white m-0">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 m-0 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section className="max-w-3xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Questions &amp; Answers
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 m-0">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="rounded-3xl bg-white border border-zinc-200/90 shadow-xs divide-y divide-zinc-100 overflow-hidden">
            {PRICING_FAQS.map((faq) => {
              const isOpen = openFaqId === faq.id
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left bg-transparent border-none cursor-pointer hover:bg-zinc-50/70 transition-colors"
                  >
                    <span className="text-sm sm:text-base font-semibold text-zinc-900">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-zinc-900' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      </main>

      <Footer />

      <EnterpriseEnquiryModal
        isOpen={enterpriseModalOpen}
        onClose={() => setEnterpriseModalOpen(false)}
        billingCycle={billingCycle}
      />
    </div>
  )
}
