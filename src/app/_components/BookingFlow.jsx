'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '../_context/AuthContext'
import Step1Model from './Step1Model'

function BookModelContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading } = useAuth()

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login?redirect=/book')
    }
  }, [loading, user, router])

  const [selectedPhone, setSelectedPhone] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('screencare_selected_phone')
        if (saved) return JSON.parse(saved)
      } catch (e) {}
    }
    return null
  })

  const categoryParam = searchParams.get('category')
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

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (selectedPhone) {
        localStorage.setItem('screencare_selected_phone', JSON.stringify(selectedPhone))
      }
      if (selectedCategory) {
        localStorage.setItem('screencare_selected_category', selectedCategory)
      }
    }
  }, [selectedPhone, selectedCategory])

  const handleSelectPhone = (phone) => {
    setSelectedPhone(phone)
    if (typeof window !== 'undefined') {
      localStorage.setItem('screencare_selected_phone', JSON.stringify(phone))
    }
  }

  const handleNext = () => {
    const phoneId = selectedPhone?._id || selectedPhone?.id || ''
    const params = new URLSearchParams()
    if (phoneId) params.set('phoneId', phoneId)
    if (selectedCategory) params.set('category', selectedCategory)
    router.push(`/book/accessories?${params.toString()}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="w-10 h-10 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium text-gray-600">Verifying session with backend...</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center font-sans">
        <p className="text-sm text-gray-500">Sign-in required. Redirecting to login...</p>
      </div>
    )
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
    <div className="min-h-screen bg-[#f8f9fb] py-6">
      <Step1Model
        selectedPhone={selectedPhone}
        onSelectPhone={handleSelectPhone}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onNext={handleNext}
      />
    </div>
  )
}

export default function BookingFlow() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8f9fb]" />}>
      <BookModelContent />
    </Suspense>
  )
}
