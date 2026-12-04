'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'motion/react'
import { useAuth } from '../_context/AuthContext'
import Step1Model from '../_components/Step1Model'
import Step2Protector from '../_components/Step2Protector'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

const BUSINESS_STEPS = [
  { id: 1, label: 'Business Info' },
  { id: 2, label: 'Phone Model' },
  { id: 3, label: 'Protectors & Cart' },
]

function BusinessFlowContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user } = useAuth()

  const stepParam = parseInt(searchParams.get('step') || '1', 10)
  const currentStep = Math.min(Math.max(isNaN(stepParam) ? 1 : stepParam, 1), 3)

  const goToStep = (stepNumber) => {
    router.push(`/business?step=${stepNumber}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Step 1: Business Basic Information
  const [businessProfile, setBusinessProfile] = useState({
    shopName: '',
    contactPerson: '',
    mobileNumber: '',
    whatsappNumber: '',
    gstNumber: '',
  })
  const [businessErrors, setBusinessErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)
  const [saveError, setSaveError] = useState('')

  // Step 2 & 3: Selected Phone Model, Category & Protector (matching Individual flow)
  const [selectedPhone, setSelectedPhone] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState('tempered-glass')
  const [selectedProtector, setSelectedProtector] = useState(null)

  // Hydrate saved business profile & selected phone from localStorage / backend
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      try {
        const savedProfile = localStorage.getItem('screencare_business_profile')
        if (savedProfile && active) {
          const parsed = JSON.parse(savedProfile)
          setBusinessProfile((prev) => ({ ...prev, ...parsed }))
        }
        const savedPhone = localStorage.getItem('screencare_business_selected_phone')
        if (savedPhone && active) {
          setSelectedPhone(JSON.parse(savedPhone))
        }
      } catch {}
    }, 0)

    // Also fetch saved business profile from backend if user is logged in
    fetch(`${BACKEND_URL}/business/profile`, {
      method: 'GET',
      credentials: 'include',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data && active) {
          const p = json.data
          setBusinessProfile((prev) => ({
            shopName: prev.shopName || p.shopName || '',
            contactPerson: prev.contactPerson || p.contactPerson || '',
            mobileNumber: prev.mobileNumber || p.mobileNumber || '',
            whatsappNumber: prev.whatsappNumber || p.whatsappNumber || '',
            gstNumber: prev.gstNumber || p.gstNumber || '',
          }))
        }
      })
      .catch(() => {})

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (!user) return
    const timer = setTimeout(() => {
      setBusinessProfile((prev) => ({
        ...prev,
        contactPerson: prev.contactPerson || user.name || '',
        mobileNumber: prev.mobileNumber || user.phone || '',
        whatsappNumber: prev.whatsappNumber || user.phone || '',
      }))
    }, 0)
    return () => clearTimeout(timer)
  }, [user])

  const validateBusinessInfo = () => {
    const errs = {}
    if (!businessProfile.shopName.trim()) errs.shopName = 'Shop / Business name is required'
    if (!businessProfile.contactPerson.trim()) errs.contactPerson = 'Contact person name is required'
    if (!businessProfile.mobileNumber.trim() || businessProfile.mobileNumber.replace(/\D/g, '').length < 10) {
      errs.mobileNumber = 'Enter a valid 10-digit mobile number'
    }
    if (!businessProfile.whatsappNumber.trim() || businessProfile.whatsappNumber.replace(/\D/g, '').length < 10) {
      errs.whatsappNumber = 'Enter a valid 10-digit WhatsApp number'
    }
    setBusinessErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSaveBusinessInfo = async (e) => {
    e.preventDefault()
    setSaveError('')
    if (!validateBusinessInfo()) return

    try {
      setSavingProfile(true)
      const res = await fetch(`${BACKEND_URL}/business/profile`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(businessProfile),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Could not save business information')
      }
      try {
        localStorage.setItem('screencare_business_profile', JSON.stringify(businessProfile))
        localStorage.setItem('screencare_order_type', 'business')
      } catch {}
      goToStep(2)
    } catch (err) {
      setSaveError(err.message || 'Failed to save business information')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSelectPhone = (phone) => {
    setSelectedPhone(phone)
    try {
      localStorage.setItem('screencare_business_selected_phone', JSON.stringify(phone))
    } catch {}
  }

  const progressPercent = (currentStep / BUSINESS_STEPS.length) * 100

  if (user?.hasIndividualAccount && !user?.hasBusinessAccount) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 font-sans bg-[#f8f9fb]">
        <div className="max-w-md w-full bg-white rounded-3xl border border-amber-200 p-8 text-center shadow-sm space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto text-2xl font-bold">
            👤
          </div>
          <h1 className="text-xl font-extrabold text-gray-900 m-0">
            Individual Account Detected
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed m-0">
            Business and Individual accounts are separate. Please sign in or create a separate Business account to prepare a Business plan.
          </p>
          <div className="space-y-2.5">
            <Link
              href="/login?redirect=/business"
              className="inline-block w-full py-3 px-6 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-sm font-bold no-underline"
            >
              Sign In with Business Account →
            </Link>
            <Link
              href="/book"
              className="inline-block w-full py-2.5 px-6 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs font-bold no-underline"
            >
              Continue Individual Booking
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-24 font-sans">
      {/* Step Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-3 flex items-center justify-between text-sm">
          <div>
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={() => goToStep(currentStep - 1)}
                className="text-gray-600 hover:text-gray-900 font-semibold bg-transparent border-none cursor-pointer p-0"
              >
                ← Back
              </button>
            ) : (
              <span className="font-bold text-[#4361EE]">Business Bulk Order</span>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-6">
            {BUSINESS_STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id === 1 || (s.id === 2 && businessProfile.shopName) || (s.id === 3 && selectedPhone)) {
                    goToStep(s.id)
                  }
                }}
                className={`text-xs font-bold bg-transparent border-none cursor-pointer ${
                  currentStep === s.id
                    ? 'text-[#4361EE]'
                    : currentStep > s.id
                    ? 'text-emerald-600'
                    : 'text-gray-400'
                }`}
              >
                {s.id}. {s.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-semibold text-gray-500">
            Step {currentStep} of {BUSINESS_STEPS.length}
          </span>
        </div>
        <div className="w-full h-1 bg-gray-100">
          <div
            className="h-full bg-[#4361EE] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-8">
        <AnimatePresence mode="wait">
          {/* ── STEP 1: BUSINESS BASIC INFORMATION ── */}
          {currentStep === 1 && (
            <motion.div
              key="biz-step-1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="max-w-[780px] mx-auto bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-sm"
            >
              <div className="mb-6">
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 px-3 py-1 rounded-full mb-2">
                  B2B / Shop Owner Onboarding
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 m-0">
                  Business Basic Information
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  Enter your shop or company details first. We&apos;ll save your profile to our database before you select phone models &amp; stock quantities.
                </p>
              </div>

              {saveError && (
                <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {saveError}
                </div>
              )}

              <form onSubmit={handleSaveBusinessInfo} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Shop / Business Name *
                    </label>
                    <input
                      type="text"
                      value={businessProfile.shopName}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, shopName: e.target.value })}
                      placeholder="e.g. Apex Mobile Hub"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm focus:border-[#4361EE] outline-none"
                    />
                    {businessErrors.shopName && (
                      <p className="text-[11px] text-red-600 mt-1">{businessErrors.shopName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Contact Person *
                    </label>
                    <input
                      type="text"
                      value={businessProfile.contactPerson}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, contactPerson: e.target.value })}
                      placeholder="Full name"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm focus:border-[#4361EE] outline-none"
                    />
                    {businessErrors.contactPerson && (
                      <p className="text-[11px] text-red-600 mt-1">{businessErrors.contactPerson}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      value={businessProfile.mobileNumber}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, mobileNumber: e.target.value })}
                      placeholder="10-digit mobile"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm focus:border-[#4361EE] outline-none"
                    />
                    {businessErrors.mobileNumber && (
                      <p className="text-[11px] text-red-600 mt-1">{businessErrors.mobileNumber}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      value={businessProfile.whatsappNumber}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, whatsappNumber: e.target.value })}
                      placeholder="10-digit WhatsApp"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm focus:border-[#4361EE] outline-none"
                    />
                    {businessErrors.whatsappNumber && (
                      <p className="text-[11px] text-red-600 mt-1">{businessErrors.whatsappNumber}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      GST Number (optional)
                    </label>
                    <input
                      type="text"
                      value={businessProfile.gstNumber}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, gstNumber: e.target.value.toUpperCase() })}
                      placeholder="22AAAAA0000A1Z5"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm uppercase focus:border-[#4361EE] outline-none"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-7 py-3 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white font-bold text-sm shadow-sm border-none cursor-pointer disabled:opacity-60"
                  >
                    {savingProfile ? 'Saving...' : 'Save & Select Phone Model →'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* ── STEP 2: SELECT PHONE MODEL (SIMILAR TO INDIVIDUAL FLOW) ── */}
          {currentStep === 2 && (
            <motion.div
              key="biz-step-2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <Step1Model
                selectedPhone={selectedPhone}
                onSelectPhone={handleSelectPhone}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onNext={() => goToStep(3)}
              />
            </motion.div>
          )}

          {/* ── STEP 3: TEMPERED GLASS & FLIP COVER + ADD TO CART & STOCK +/- ── */}
          {currentStep === 3 && (
            <motion.div
              key="biz-step-3"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* Business Context + Category Switcher Bar */}
              <div className="max-w-[1140px] mx-auto bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="px-3.5 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
                  >
                    ← Change Phone Model
                  </button>
                  {businessProfile.shopName && (
                    <span className="text-xs font-semibold text-gray-600">
                      Ordering for <strong className="text-gray-900">{businessProfile.shopName}</strong>
                    </span>
                  )}
                </div>

                <div className="inline-flex rounded-xl bg-gray-100 p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('tempered-glass')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold border-none cursor-pointer transition-all ${
                      selectedCategory === 'tempered-glass'
                        ? 'bg-[#4361EE] text-white shadow-2xs'
                        : 'bg-transparent text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Tempered Glass
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('flip-cover')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold border-none cursor-pointer transition-all ${
                      selectedCategory === 'flip-cover'
                        ? 'bg-[#4361EE] text-white shadow-2xs'
                        : 'bg-transparent text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Flip Cover
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('6b10f01d44e87755d2245207')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold border-none cursor-pointer transition-all ${
                      selectedCategory === '6b10f01d44e87755d2245207' || selectedCategory === 'decorate-me-kit'
                        ? 'bg-[#4361EE] text-white shadow-2xs'
                        : 'bg-transparent text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Decorate Me Kit
                  </button>
                </div>
              </div>

              <Step2Protector
                selectedPhone={selectedPhone}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                selectedProtector={selectedProtector}
                onSelectProtector={setSelectedProtector}
                checkoutHref="/cart?type=business"
                onNext={() => router.push('/cart?type=business')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default function BusinessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center">
          <div className="w-9 h-9 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
        </div>
      }
    >
      <BusinessFlowContent />
    </Suspense>
  )
}
