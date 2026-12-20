'use client'

import { BILLING_CONFIG } from '../../_lib/pricingConfig'

export default function BillingToggle({ billingCycle, onChange }) {
  const isYearly = billingCycle === 'yearly'

  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-3">
      <div
        role="group"
        aria-label="Billing cycle"
        className="inline-flex items-center rounded-full bg-white p-1 border border-zinc-200 shadow-xs"
      >
        <button
          type="button"
          onClick={() => onChange('monthly')}
          aria-pressed={!isYearly}
          className={`rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer border-none ${
            !isYearly
              ? 'bg-[#111317] text-white shadow-xs'
              : 'bg-transparent text-zinc-600 hover:text-zinc-900'
          }`}
        >
          Monthly
        </button>
        <button
          type="button"
          onClick={() => onChange('yearly')}
          aria-pressed={isYearly}
          className={`rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer border-none ${
            isYearly
              ? 'bg-[#111317] text-white shadow-xs'
              : 'bg-transparent text-zinc-600 hover:text-zinc-900'
          }`}
        >
          Yearly
        </button>
      </div>

      <span className="inline-flex items-center rounded-full bg-[#111317] px-3 py-1.5 text-[11px] font-bold tracking-wide text-white shadow-xs">
        {BILLING_CONFIG.yearlyBadgeText}
      </span>
    </div>
  )
}
