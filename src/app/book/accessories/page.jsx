'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '../../_context/AuthContext'
import Step2Protector, { PROTECTORS } from '../../_components/Step2Protector'

function AccessoriesPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading } = useAuth()

  const phoneIdParam = searchParams.get('phoneId')
  const categoryParam = searchParams.get('category')

  useEffect(() => {
    if (!loading && !user) {
      const qs = searchParams.toString()
      router.replace(`/login?redirect=${encodeURIComponent(`/book/accessories${qs ? `?${qs}` : ''}`)}`)
    }
  }, [loading, user, router, searchParams])

  const [selectedPhone, setSelectedPhone] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('screencare_selected_phone')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (!phoneIdParam || (parsed._id || parsed.id) === phoneIdParam) {
            return parsed
          }
        }
      } catch (e) {}
    }
    return phoneIdParam ? { _id: phoneIdParam, id: phoneIdParam } : null
  })

  const [selectedCategory, setSelectedCategory] = useState(() => {
    if (categoryParam) {
      const lower = categoryParam.toLowerCase()
      return lower === '6b10f01d44e87755d2245207' || lower.includes('decorate') || lower.includes('kit')
        ? '6b10f01d44e87755d2245207'
        : lower.includes('flip')
        ? 'flip-cover'
        : 'tempered-glass'
    }
    if (typeof window !== 'undefined') {
      try {
        const savedCat = localStorage.getItem('screencare_selected_category')
        if (savedCat) return savedCat
      } catch (e) {}
    }
    return 'tempered-glass'
  })

  const [selectedProtector, setSelectedProtector] = useState(PROTECTORS[0])

  useEffect(() => {
    if (categoryParam) {
      const lower = categoryParam.toLowerCase()
      const nextCat =
        lower === '6b10f01d44e87755d2245207' || lower.includes('decorate') || lower.includes('kit')
          ? '6b10f01d44e87755d2245207'
          : lower.includes('flip')
          ? 'flip-cover'
          : 'tempered-glass'
      const t = setTimeout(() => setSelectedCategory(nextCat), 0)
      return () => clearTimeout(t)
    }
  }, [categoryParam])

  useEffect(() => {
    if (!phoneIdParam) return
    const backendUrl = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'
    fetch(`${backendUrl}/phone/${phoneIdParam}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const p = json?.data || json
        if (p && (p._id || p.id)) {
          const formatted = {
            ...p,
            brand: p.brandName || p.brandId?.name || p.brand || '',
            model: p.name || p.model || '',
          }
          setSelectedPhone(formatted)
          if (typeof window !== 'undefined') {
            localStorage.setItem('screencare_selected_phone', JSON.stringify(formatted))
          }
        }
      })
      .catch(() => {})
  }, [phoneIdParam])

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="w-10 h-10 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium text-gray-600">Loading accessories...</p>
      </div>
    )
  }

  if (!user) {
    return null
  }

  if (user.hasBusinessAccount) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 font-sans bg-[#f8f9fb]">
        <div className="max-w-md w-full bg-white rounded-3xl border border-amber-200 p-8 text-center shadow-sm space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto text-2xl font-bold">
            🏢
          </div>
          <h1 className="text-xl font-extrabold text-gray-900 m-0">
            Business Account Detected
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed m-0">
            Business and Individual accounts are separate. You have already registered a Business Account, so please prepare your Business plan first or sign in with a separate Individual account.
          </p>
          <div className="space-y-2.5">
            <Link
              href="/business"
              className="inline-block w-full py-3 px-6 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-sm font-bold no-underline"
            >
              Prepare Business Plan →
            </Link>
            <Link
              href="/login?redirect=/book"
              className="inline-block w-full py-2.5 px-6 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs font-bold no-underline"
            >
              Sign In with Individual Account
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-20">
      <div className="max-w-[1050px] mx-auto px-6 pt-6 flex items-center justify-between">
        <Link
          href="/book"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-[#4361EE] no-underline"
        >
          <span>← Change Phone Model</span>
        </Link>
        <Link
          href="/cart"
          className="text-sm font-bold text-[#4361EE] hover:underline no-underline"
        >
          View Cart →
        </Link>
      </div>

      <Step2Protector
        selectedPhone={selectedPhone}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        selectedProtector={selectedProtector}
        onSelectProtector={setSelectedProtector}
        onNext={() => router.push('/cart')}
      />
    </div>
  )
}

export default function AccessoriesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8f9fb]" />}>
      <AccessoriesPageContent />
    </Suspense>
  )
}
