'use client'

import { CheckCircle2 } from 'lucide-react'

const STEPS = [
  { id: 1, label: 'Account' },
  { id: 2, label: 'Business Details' },
  { id: 3, label: 'Verification' },
  { id: 4, label: 'Subscription' },
  { id: 5, label: 'Dashboard' },
]

export default function VendorOnboardingProgress({ currentStep = 2 }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-3.5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        {STEPS.map((step) => {
          const isDone = step.id < currentStep
          const isActive = step.id === currentStep
          return (
            <div
              key={step.id}
              className={`inline-flex items-center gap-1.5 ${
                isDone
                  ? 'text-emerald-600'
                  : isActive
                    ? 'text-[#4361EE] font-bold'
                    : 'text-zinc-400'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
                    isActive
                      ? 'bg-[#4361EE] text-white'
                      : 'bg-zinc-100 text-zinc-500'
                  }`}
                >
                  {step.id}
                </span>
              )}
              <span>{step.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
