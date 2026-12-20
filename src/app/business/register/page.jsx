'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Building2,
  User,
  Phone,
  MapPin,
  FileUp,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../../_context/AuthContext'
import { vendorPath } from '../../_lib/vendorRouting'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

const BUSINESS_TYPES = [
  'Mobile Accessories Retail Store',
  'Smartphone Repair & Service Shop',
  'Multi-Brand Telecom Showroom',
  'Wholesale Distributor',
  'Corporate / Enterprise Fleet',
  'Other',
]

export default function VendorRegistrationPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()

  const [loadingStatus, setLoadingStatus] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const [form, setForm] = useState({
    shopName: '',
    contactPerson: '',
    businessType: '',
    gstNumber: '',
    businessEmail: '',
    mobileNumber: '',
    shopAddress: '',
    city: '',
    pincode: '',
    documentName: '',
    documentData: '',
  })

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.replace(`/login?redirect=${encodeURIComponent(vendorPath('/register'))}`)
      return
    }

    let active = true
    ;(async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/business/vendor-status`, {
          credentials: 'include',
        })
        const json = await res.json().catch(() => ({}))
        if (!active) return

        const p = json?.profile
        if (p) {
          if (p.verificationStatus === 'approved' && p.subscriptionStatus === 'active') {
            router.replace(vendorPath('/'))
            return
          }
          if (p.verificationStatus === 'approved' && p.subscriptionStatus !== 'active') {
            router.replace(vendorPath('/subscribe'))
            return
          }
          setForm({
            shopName: p.businessName || p.shopName || '',
            contactPerson: p.ownerName || p.contactPerson || user.name || '',
            businessType: p.businessType || '',
            gstNumber: p.gstNumber || '',
            businessEmail: p.businessEmail || user.email || '',
            mobileNumber: p.mobileNumber || user.phone || '',
            shopAddress: p.shopAddress || '',
            city: p.city || '',
            pincode: p.pincode || '',
            documentName: p.documentName || '',
            documentData: p.documentData || '',
          })
        } else {
          setForm((prev) => ({
            ...prev,
            contactPerson: prev.contactPerson || user.name || '',
            businessEmail: prev.businessEmail || user.email || '',
            mobileNumber: prev.mobileNumber || user.phone || '',
          }))
        }
      } catch {
        // Allow form fill even if initial fetch fails
      } finally {
        if (active) setLoadingStatus(false)
      }
    })()

    return () => {
      active = false
    }
  }, [authLoading, user, router])

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setError('Document file must be smaller than 5 MB.')
      return
    }
    setError('')
    const reader = new FileReader()
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        documentName: file.name,
        documentData: typeof reader.result === 'string' ? reader.result : '',
      }))
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')

    if (
      !form.shopName.trim() ||
      !form.contactPerson.trim() ||
      !form.businessType.trim() ||
      !form.businessEmail.trim() ||
      !form.mobileNumber.trim() ||
      !form.shopAddress.trim() ||
      !form.city.trim() ||
      !form.pincode.trim()
    ) {
      setError('Please complete all required fields across Business, Contact, and Address sections.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`${BACKEND_URL}/business/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Failed to submit registration')
      }
      setSuccessMsg('Application submitted! Redirecting to verification status...')
      setTimeout(() => {
        router.replace(vendorPath('/'))
      }, 900)
    } catch (err) {
      setError(err.message || 'Submission failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading || loadingStatus) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#f4f5f7]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-zinc-600">
          <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
          <span>Loading partner registration...</span>
        </div>
      </div>
    )
  }

  const inputCls =
    'w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10'

  return (
    <div className="min-h-screen bg-[#f4f5f7] py-10 sm:py-14 px-4 sm:px-6 font-sans">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Step Progress Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white border border-zinc-200/90 px-5 py-3.5 text-xs font-semibold text-zinc-500">
          <span className="text-emerald-600">1. Account Ready ✓</span>
          <span className="text-zinc-950 font-bold">2. Business Registration</span>
          <span>3. Verification &amp; Approval</span>
          <span>4. Subscription</span>
          <span>5. Dashboard</span>
        </div>

        {/* Header */}
        <div className="rounded-3xl bg-[#0e1014] text-white p-7 sm:p-9 border border-zinc-800 shadow-lg space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Become an ApexGuard Partner
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0">
            Registration
          </h1>
          <p className="text-sm text-zinc-400 m-0">
            Register your business to access wholesale products and exclusive bulk pricing.
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Business Information */}
          <section className="rounded-3xl bg-white border border-zinc-200/90 p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 border-b border-zinc-100 pb-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-100 text-zinc-800">
                <Building2 className="h-4 w-4" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 m-0">
                1. Business Information
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Business Name *
                </label>
                <input
                  required
                  type="text"
                  className={inputCls}
                  value={form.shopName}
                  onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                  placeholder="e.g. CityFone Accessories"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Owner Name *
                </label>
                <input
                  required
                  type="text"
                  className={inputCls}
                  value={form.contactPerson}
                  onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                  placeholder="Full name of business owner"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Business Type *
                </label>
                <select
                  required
                  className={inputCls}
                  value={form.businessType}
                  onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                >
                  <option value="">Select type</option>
                  {BUSINESS_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  GST Number (if applicable)
                </label>
                <input
                  type="text"
                  className={inputCls}
                  value={form.gstNumber}
                  onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })}
                  placeholder="e.g. 29ABCDE1234F1Z5"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Contact Information */}
          <section className="rounded-3xl bg-white border border-zinc-200/90 p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 border-b border-zinc-100 pb-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-100 text-zinc-800">
                <Phone className="h-4 w-4" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 m-0">
                2. Contact Information
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Business Email *
                </label>
                <input
                  required
                  type="email"
                  className={inputCls}
                  value={form.businessEmail}
                  onChange={(e) => setForm({ ...form, businessEmail: e.target.value })}
                  placeholder="orders@yourshop.com"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Mobile Number *
                </label>
                <input
                  required
                  type="tel"
                  className={inputCls}
                  value={form.mobileNumber}
                  onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                  placeholder="10-digit mobile number"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Business Address */}
          <section className="rounded-3xl bg-white border border-zinc-200/90 p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 border-b border-zinc-100 pb-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-100 text-zinc-800">
                <MapPin className="h-4 w-4" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 m-0">
                3. Business Address
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Shop Address *
                </label>
                <textarea
                  required
                  rows={2}
                  className={`${inputCls} resize-y`}
                  value={form.shopAddress}
                  onChange={(e) => setForm({ ...form, shopAddress: e.target.value })}
                  placeholder="Shop No., Building / Market Name, Street"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    City *
                  </label>
                  <input
                    required
                    type="text"
                    className={inputCls}
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g. Bengaluru"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    PIN Code *
                  </label>
                  <input
                    required
                    type="text"
                    maxLength={6}
                    className={inputCls}
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
                    placeholder="6-digit PIN code"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 4: Documents */}
          <section className="rounded-3xl bg-white border border-zinc-200/90 p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 border-b border-zinc-100 pb-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-100 text-zinc-800">
                <FileUp className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-zinc-900 m-0">
                  4. Documents
                </h2>
                <p className="text-xs text-zinc-500 m-0">
                  Upload business proof (GST certificate, shop registration, or other accepted proof)
                </p>
              </div>
            </div>

            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50/70 p-6 text-center cursor-pointer hover:border-zinc-500 transition-colors">
              <FileUp className="h-6 w-6 text-zinc-500 mb-2" />
              <span className="text-sm font-semibold text-zinc-800">
                {form.documentName ? `Selected: ${form.documentName}` : 'Click to upload business proof'}
              </span>
              <span className="text-xs text-zinc-500 mt-1">
                PDF, JPG, PNG, or WEBP up to 5 MB
              </span>
              <input
                type="file"
                accept=".pdf,image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {form.documentData && (
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-700 truncate">
                    Uploaded Preview: {form.documentName || 'Business Proof'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, documentName: '', documentData: '' }))
                    }
                    className="rounded-lg bg-white border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
                {String(form.documentData).startsWith('data:application/pdf') ? (
                  <iframe
                    src={form.documentData}
                    title={form.documentName || 'Business Proof PDF'}
                    className="w-full h-64 rounded-xl border border-zinc-200 bg-white"
                  />
                ) : (
                  <img
                    src={form.documentData}
                    alt={form.documentName || 'Business Proof'}
                    className="max-h-64 w-auto rounded-xl border border-zinc-200 bg-white object-contain"
                  />
                )}
              </div>
            )}
          </section>

          <div className="flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-[#111317] px-8 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-zinc-800 disabled:opacity-60 border-none cursor-pointer transition-colors"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <User className="h-4 w-4" />}
              <span>{submitting ? 'Submitting Application...' : 'Submit Application'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
