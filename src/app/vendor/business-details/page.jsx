'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Building2,
  Phone,
  MapPin,
  Image as ImageIcon,
  Save,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
} from 'lucide-react'
import { useAuth } from '../../_context/AuthContext'
import { vendorFetch } from '../../_lib/vendorApi'
import { vendorPath } from '../../_lib/vendorRouting'
import VendorOnboardingProgress from '../_components/VendorOnboardingProgress'

const BUSINESS_TYPES = [
  'Mobile Accessories Manufacturer',
  'Wholesale Distributor',
  'Multi-Brand Telecom Supplier',
  'Tempered Glass & Film Fabricator',
  'Cases & Skins Supplier',
  'Other',
]

export default function VendorBusinessDetailsPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [currentStatus, setCurrentStatus] = useState('NOT_SUBMITTED')
  const [needsReverificationConfirm, setNeedsReverificationConfirm] = useState(false)

  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    businessType: '',
    gstNumber: '',
    panReference: '',
    businessEmail: '',
    mobileNumber: '',
    shopAddress: '',
    city: '',
    state: '',
    pincode: '',
    businessDescription: '',
    businessLogo: '',
  })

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
        const v = res.vendor
        if (v) {
          setCurrentStatus(v.verificationStatus || 'NOT_SUBMITTED')
          setForm({
            businessName: v.businessName || '',
            ownerName: v.ownerName || user.name || '',
            businessType: v.businessType || '',
            gstNumber: v.gstNumber || '',
            panReference: v.panReference || '',
            businessEmail: v.businessEmail || user.email || '',
            mobileNumber: v.mobileNumber || user.phone || '',
            shopAddress: v.shopAddress || '',
            city: v.city || '',
            state: v.state || '',
            pincode: v.pincode || '',
            businessDescription: v.businessDescription || '',
            businessLogo: v.businessLogo || '',
          })
        } else {
          setForm((prev) => ({
            ...prev,
            ownerName: user.name || '',
            businessEmail: user.email || '',
            mobileNumber: user.phone || '',
          }))
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authLoading, user, router])

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Business logo must be an image file (PNG, JPG, WEBP).')
      return
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setError('Business logo must be smaller than 1.5 MB.')
      return
    }
    setError('')
    const reader = new FileReader()
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        businessLogo: typeof reader.result === 'string' ? reader.result : '',
      }))
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async (isDraft = false, confirmReverification = false) => {
    setError('')
    setSuccess('')
    setSaving(true)

    try {
      const res = await vendorFetch('/api/vendor/business-details', {
        method: 'POST',
        body: JSON.stringify({ ...form, isDraft, confirmReverification }),
      })
      setNeedsReverificationConfirm(false)
      setSuccess(res.message || 'Business details saved.')
      if (!isDraft) {
        setTimeout(() => {
          router.push(vendorPath('/verification'))
        }, 650)
      }
    } catch (err) {
      if (err?.data?.requiresReverification) {
        setNeedsReverificationConfirm(true)
      }
      setError(err.message || 'Failed to save business details.')
    } finally {
      setSaving(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f5f7]">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
      </div>
    )
  }

  const inputCls =
    'w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10'

  return (
    <div className="min-h-screen bg-[#f4f5f7] py-10 px-4 sm:px-6 font-sans">
      <div className="max-w-3xl mx-auto space-y-6">
        <VendorOnboardingProgress currentStep={2} />

        <div className="rounded-3xl bg-gradient-to-br from-[#172554] via-[#2746c9] to-[#4361EE] text-white p-7 sm:p-8 border border-blue-500/30 shadow-md space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
            Step 2 • Supplier Profile
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0">
            Business Details
          </h1>
          <p className="text-sm text-blue-100/90 m-0">
            Enter your company information. Save as a draft anytime or submit to proceed to document verification.
          </p>
        </div>

        {currentStatus === 'APPROVED' && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-800">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Your business is currently <strong>APPROVED</strong>. Modifying Business Name, GSTIN, or Shop Address will require re-verification.
            </span>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </span>
            {needsReverificationConfirm && (
              <button
                type="button"
                onClick={() => handleSave(false, true)}
                className="shrink-0 rounded-full bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white border-none cursor-pointer"
              >
                Confirm &amp; Re-verify
              </button>
            )}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSave(false, false)
          }}
          className="space-y-6"
        >
          {/* Business Information */}
          <section className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <Building2 className="h-4 w-4 text-zinc-700" />
              <h2 className="text-base font-bold text-zinc-900 m-0">Business Information</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Business Name *</label>
                <input
                  required
                  type="text"
                  className={inputCls}
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Owner&apos;s Full Name *</label>
                <input
                  required
                  type="text"
                  className={inputCls}
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Business Type *</label>
                <select
                  required
                  className={inputCls}
                  value={form.businessType}
                  onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                >
                  <option value="">Select type</option>
                  {BUSINESS_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">GSTIN (if applicable)</label>
                <input
                  type="text"
                  className={inputCls}
                  value={form.gstNumber}
                  onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })}
                  placeholder="29ABCDE1234F1Z5"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">PAN Reference (masked/optional)</label>
                <input
                  type="text"
                  maxLength={10}
                  className={inputCls}
                  value={form.panReference}
                  onChange={(e) => setForm({ ...form, panReference: e.target.value.toUpperCase() })}
                  placeholder="ABCDE****F"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Business Description</label>
              <textarea
                rows={3}
                className={inputCls}
                value={form.businessDescription}
                onChange={(e) => setForm({ ...form, businessDescription: e.target.value })}
                placeholder="Describe your product lines, manufacturing/supply capacity..."
              />
            </div>
          </section>

          {/* Contact */}
          <section className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <Phone className="h-4 w-4 text-zinc-700" />
              <h2 className="text-base font-bold text-zinc-900 m-0">Contact Information</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Business Email *</label>
                <input
                  required
                  type="email"
                  className={inputCls}
                  value={form.businessEmail}
                  onChange={(e) => setForm({ ...form, businessEmail: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Mobile Number *</label>
                <input
                  required
                  type="tel"
                  className={inputCls}
                  value={form.mobileNumber}
                  onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                />
              </div>
            </div>
          </section>

          {/* Address */}
          <section className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <MapPin className="h-4 w-4 text-zinc-700" />
              <h2 className="text-base font-bold text-zinc-900 m-0">Business Address</h2>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Business Address *</label>
              <textarea
                required
                rows={2}
                className={inputCls}
                value={form.shopAddress}
                onChange={(e) => setForm({ ...form, shopAddress: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">City *</label>
                <input
                  required
                  type="text"
                  className={inputCls}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">State *</label>
                <input
                  required
                  type="text"
                  className={inputCls}
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">PIN Code *</label>
                <input
                  required
                  type="text"
                  maxLength={6}
                  className={inputCls}
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
                />
              </div>
            </div>
          </section>

          {/* Logo */}
          <section className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <ImageIcon className="h-4 w-4 text-zinc-700" />
              <h2 className="text-base font-bold text-zinc-900 m-0">Business Logo (Optional)</h2>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {form.businessLogo && (
                <img
                  src={form.businessLogo}
                  alt="Business Logo"
                  className="h-16 w-16 rounded-2xl object-cover border border-zinc-200 bg-white"
                />
              )}
              <label className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer">
                <ImageIcon className="h-4 w-4" />
                <span>{form.businessLogo ? 'Change Logo' : 'Upload Logo'}</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true, false)}
              className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-3 text-xs sm:text-sm font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Save Draft
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-[#4361EE] px-7 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>Save &amp; Continue to Verification</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
