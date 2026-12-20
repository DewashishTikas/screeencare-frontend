'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../_context/AuthContext'
import { vendorFetch } from '../_lib/vendorApi'
import { onboardingStepToPath, vendorPath } from '../_lib/vendorRouting'

export default function VendorEntryPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()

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
        router.replace(onboardingStepToPath(res.nextStep))
      })
      .catch(() => {
        if (active) router.replace(vendorPath('/business-details'))
      })

    return () => {
      active = false
    }
  }, [authLoading, user, router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f5f7]">
      <div className="flex items-center gap-2.5 text-sm font-medium text-zinc-600">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
        <span>Checking vendor onboarding status...</span>
      </div>
    </div>
  )
}
