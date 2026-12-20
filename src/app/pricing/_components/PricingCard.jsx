'use client'

import { motion, AnimatePresence } from 'motion/react'
import { ArrowUpRight, Check, Sparkles } from 'lucide-react'
import { getPlanPricingDisplay } from '../../_lib/pricingConfig'

export default function PricingCard({
  plan,
  billingCycle,
  index = 0,
  isAuthenticated = false,
  onSelectPlan,
  onOpenEnterpriseModal,
}) {
  const isHighlighted = Boolean(plan.popular)
  const pricing = getPlanPricingDisplay(plan, billingCycle)

  const buttonLabel = isAuthenticated
    ? plan.isEnterprise
      ? plan.ctaLabel
      : 'Buy Now'
    : 'Sign Up'

  const handleAction = () => {
    if (!isAuthenticated) {
      onSelectPlan?.(plan)
      return
    }
    if (plan.isEnterprise) {
      onOpenEnterpriseModal?.()
      return
    }
    onSelectPlan?.(plan)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      className={`group relative h-full flex flex-col rounded-3xl p-2.5 transition-all duration-300 hover:-translate-y-1 ${
        isHighlighted
          ? 'bg-[#0e1014] text-white border border-zinc-800 shadow-[0_24px_60px_rgba(15,17,21,0.28)]'
          : 'bg-white text-zinc-900 border border-zinc-200/90 shadow-[0_8px_30px_rgba(15,17,21,0.05)] hover:border-zinc-300'
      }`}
    >
      {/* Top Summary Box */}
      <div
        className={`relative overflow-hidden rounded-2xl p-6 sm:p-7 ${
          isHighlighted
            ? 'bg-gradient-to-b from-[#1a1e26] to-[#111318] border border-zinc-800/90'
            : 'bg-zinc-50/90 border border-zinc-100'
        }`}
      >
        {isHighlighted && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-0 h-44 w-44 rounded-full bg-white/[0.06] blur-2xl"
          />
        )}

        <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
          <span
            className={`text-xs font-medium ${
              isHighlighted ? 'text-zinc-400' : 'text-zinc-500'
            }`}
          >
            {plan.eyebrow}
          </span>
          {isHighlighted && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white text-[#111317] px-2.5 py-1 text-[11px] font-bold tracking-tight shadow-xs">
              <Sparkles className="h-3 w-3" />
              {plan.popularLabel || 'Most Popular'}
            </span>
          )}
        </div>

        <h2
          className={`relative z-10 text-xl font-bold tracking-tight m-0 ${
            isHighlighted ? 'text-white' : 'text-zinc-900'
          }`}
        >
          {plan.displayName}
        </h2>
        <p
          className={`relative z-10 mt-1.5 text-xs sm:text-sm leading-relaxed min-h-[40px] mb-5 ${
            isHighlighted ? 'text-zinc-400' : 'text-zinc-500'
          }`}
        >
          {plan.description}
        </p>

        {/* Dynamic Price */}
        <div className="relative z-10 mb-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${plan.id}-${billingCycle}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`text-4xl font-extrabold tracking-tight ${
                    isHighlighted ? 'text-white' : 'text-zinc-950'
                  }`}
                >
                  {pricing.primaryPrice}
                </span>
                <span
                  className={`text-xs font-medium ${
                    isHighlighted ? 'text-zinc-400' : 'text-zinc-500'
                  }`}
                >
                  {pricing.unit}
                </span>
              </div>
              <p
                className={`mt-1.5 text-xs font-medium m-0 ${
                  isHighlighted ? 'text-zinc-400' : 'text-zinc-500'
                }`}
              >
                {pricing.billingNote}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Pill CTA Button */}
        <button
          type="button"
          onClick={handleAction}
          className={`relative z-10 w-full flex items-center justify-between rounded-full pl-5 pr-1.5 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer border-none ${
            isHighlighted
              ? 'bg-white text-[#111317] hover:bg-zinc-100'
              : 'bg-[#111317] text-white hover:bg-zinc-800'
          }`}
        >
          <span>{buttonLabel}</span>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-200 group-hover:translate-x-0.5 ${
              isHighlighted
                ? 'bg-[#111317] text-white'
                : 'bg-white text-[#111317]'
            }`}
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </button>

        {plan.subNote && (
          <p
            className={`relative z-10 mt-3 text-center text-[11px] m-0 ${
              isHighlighted ? 'text-zinc-500' : 'text-zinc-400'
            }`}
          >
            {plan.subNote}
          </p>
        )}
      </div>

      {/* Bottom Features Checklist */}
      <div className="px-5 py-6 sm:px-6 flex-1">
        <p
          className={`text-xs font-semibold mb-4 m-0 ${
            isHighlighted ? 'text-zinc-300' : 'text-zinc-700'
          }`}
        >
          What&apos;s included
        </p>
        <ul className="list-none m-0 p-0 space-y-3">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5 text-xs sm:text-sm">
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                  isHighlighted
                    ? 'bg-zinc-200 text-[#111317]'
                    : 'bg-zinc-900 text-white'
                }`}
              >
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              <span className={isHighlighted ? 'text-zinc-300' : 'text-zinc-600'}>
                {feature}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  )
}
