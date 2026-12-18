'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '../_context/AuthContext'
import Footer from '../_components/Footer'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

export default function ApplyTechnicianPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    city: '',
    pincode: '',
    address: '',
    skills: ['tempered_glass', 'flip_cover'],
    experienceYears: '1',
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [latestApp, setLatestApp] = useState(null)
  const [checkingLatest, setCheckingLatest] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login?redirect=/apply-technician')
    }
  }, [authLoading, user, router])

  useEffect(() => {
    if (!user) return
    let active = true

    const t = setTimeout(() => {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
      }))
    }, 0)

    const fetchLatestApplication = async () => {
      try {
        setCheckingLatest(true)
        const res = await fetch(`${BACKEND_URL}/technician-applications/my-latest`, {
          credentials: 'include',
          cache: 'no-store',
        })
        const json = await res.json().catch(() => ({}))
        if (active && res.ok) {
          setLatestApp(json.data || null)
        }
      } catch {
        // Ignore network errors and allow form display
      } finally {
        if (active) setCheckingLatest(false)
      }
    }

    fetchLatestApplication()
    return () => {
      active = false
      clearTimeout(t)
    }
  }, [user])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    if (!user) {
      router.push('/login?redirect=/apply-technician')
      return
    }

    try {
      setSubmitting(true)
      const res = await fetch(`${BACKEND_URL}/technician-applications`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          experienceYears: Number(form.experienceYears) || 0,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to submit application')
      }
      if (json.data) {
        setLatestApp(json.data)
      }
      setSubmitted(true)
    } catch (err) {
      setErrorMsg(err.message || 'Could not submit your application')
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading || !user || checkingLatest) {
    return (
      <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-[#4361EE] border-t-transparent animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1000px] mx-auto px-6 py-12 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Join Our Installer Network
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            Technician Application — Tempered Glass &amp; Flip Cover
          </h1>
          <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto">
            Apply to become a certified Apexguard doorstep technician. Once our admin team reviews your application, you will receive an instant WhatsApp update.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[820px] w-full mx-auto px-6 py-10">
        {submitted || latestApp?.status === 'pending' ? (
          <div className="bg-white rounded-3xl border border-emerald-200 p-8 sm:p-10 text-center shadow-xs space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-3xl">
              {submitted ? '✓' : '⏳'}
            </div>
            <h2 className="text-2xl font-extrabold text-gray-900 m-0">
              {submitted ? 'Application Submitted!' : 'Application Under Review'}
            </h2>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              {submitted
                ? 'Thank you for applying to Apexguard. Our admin team will review your details and send a WhatsApp notification to your mobile number once accepted or rejected.'
                : `Your technician application submitted on ${latestApp?.createdAt ? new Date(latestApp.createdAt).toLocaleDateString('en-IN') : 'recently'}${latestApp?.city ? ` (${latestApp.city})` : ''} is currently pending admin review.`}
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className="inline-block px-6 py-3 rounded-xl bg-[#4361EE] hover:bg-[#3651d4] text-white text-sm font-bold no-underline"
              >
                Back to Home
              </Link>
            </div>
          </div>
        ) : latestApp?.status === 'accepted' ? (
          <div className="bg-white rounded-3xl border border-emerald-200 p-8 sm:p-10 text-center shadow-xs space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-3xl">
              ✓
            </div>
            <h2 className="text-2xl font-extrabold text-gray-900 m-0">
              Application Approved!
            </h2>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              Congratulations! Your technician application has been accepted. You can now access the Technician Portal to view assigned jobs.
            </p>
            <div className="pt-2">
              <Link
                href="/technician"
                className="inline-block px-6 py-3 rounded-xl bg-[#4361EE] hover:bg-[#3651d4] text-white text-sm font-bold no-underline"
              >
                Open Technician Portal →
              </Link>
            </div>
          </div>
        ) : (
          <>
            {latestApp?.status === 'rejected' && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-4 text-xs sm:text-sm text-red-800 space-y-1">
                <p className="font-bold m-0">Previous Application Not Approved</p>
                <p className="m-0">
                  Your previous technician application was rejected
                  {latestApp.adminNote ? `: ${latestApp.adminNote}` : '.'} You may submit an updated application below.
                </p>
              </div>
            )}
            <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-xs">
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMsg && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm font-medium text-red-700">
                  {errorMsg}
                </div>
              )}

              {/* Personal & Contact Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="rahul@example.com"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                    WhatsApp / Mobile Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="10-digit WhatsApp number"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={form.experienceYears}
                    onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                    City *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g. Bengaluru"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    placeholder="e.g. 560001"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                  Full Address / Service Area
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Street, area, landmarks you can cover"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                  Additional Details / Past Work
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Share any relevant mobile repair or screen protector fitting experience..."
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-[#4361EE] hover:bg-[#3651d4] text-white text-sm font-bold border-none cursor-pointer transition-colors shadow-sm disabled:opacity-60"
              >
                {submitting ? 'Submitting Application...' : 'Submit Technician Application'}
              </button>
            </form>
          </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}
