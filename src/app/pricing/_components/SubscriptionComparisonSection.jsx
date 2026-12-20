'use client'

import { useState } from 'react'
import { ChevronDown, ArrowRight } from 'lucide-react'
import {
  FEATURE_COMPARISON_ROWS,
  SUBSCRIPTION_STEPS,
  PRICING_FAQS,
} from '../../_lib/pricingConfig'

export default function SubscriptionComparisonSection({ onOpenContactSales }) {
  const [openFaqId, setOpenFaqId] = useState(PRICING_FAQS[0]?.id || null)

  return (
    <div className="space-y-16">
      {/* Feature Comparison Table */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Compare Plans
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 m-0">
            Feature Comparison
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 m-0">
            Platform tools, catalogue capacity, and support levels across Starter, Growth, and Premium.
          </p>
        </div>

        <div className="overflow-x-auto rounded-3xl border border-zinc-200 bg-white shadow-xs">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/80">
                <th className="px-6 py-4 font-bold text-zinc-700">Features</th>
                <th className="px-6 py-4 font-bold text-zinc-900 text-center">Starter</th>
                <th className="px-6 py-4 font-bold text-center bg-zinc-900 text-white">
                  Growth
                </th>
                <th className="px-6 py-4 font-bold text-zinc-900 text-center">Premium</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {FEATURE_COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-zinc-50/60 transition-colors">
                  <td className="px-6 py-3.5 font-medium text-zinc-800">{row.feature}</td>
                  <td className="px-6 py-3.5 text-center text-zinc-600">{row.starter}</td>
                  <td className="px-6 py-3.5 text-center font-semibold text-zinc-900 bg-zinc-50/90">
                    {row.growth}
                  </td>
                  <td className="px-6 py-3.5 text-center text-zinc-700 font-medium">{row.premium}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-center text-xs text-zinc-500 m-0">
          Proposed launch limits and pricing. GST and applicable taxes are handled separately.
        </p>
      </section>

      {/* How Subscription Works */}
      <section className="rounded-3xl bg-[#0e1014] text-white p-7 sm:p-10 border border-zinc-800 shadow-lg space-y-6">
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            Simple Onboarding
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight text-white m-0">
            How Subscription Works
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SUBSCRIPTION_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className="rounded-2xl bg-[#161920] border border-zinc-800 p-5 space-y-2 relative"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-zinc-400">STEP {item.step}</span>
                {idx < SUBSCRIPTION_STEPS.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-zinc-600 hidden md:block" />
                )}
              </div>
              <h3 className="text-base font-bold text-white m-0">{item.title}</h3>
              <p className="text-xs sm:text-sm text-zinc-400 m-0 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>



      {/* FAQs */}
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
    </div>
  )
}
