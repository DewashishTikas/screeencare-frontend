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
      <div className="max-w-[1050px] mx-auto px-6 py-12 space-y-6 font-sans">
        <div className="h-8 w-64 rounded-xl bg-gray-200 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white rounded-3xl border border-gray-200 p-6 shadow-xs animate-pulse space-y-4"
            >
              <div className="flex gap-4">
                <div className="w-24 h-24 rounded-2xl bg-gray-200 shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-5 w-3/4 rounded bg-gray-200" />
                  <div className="h-3.5 w-1/2 rounded bg-gray-100" />
                  <div className="h-4 w-1/3 rounded bg-gray-200" />
                </div>
              </div>
              <div className="h-10 w-full rounded-xl bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!user) {
    return null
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
