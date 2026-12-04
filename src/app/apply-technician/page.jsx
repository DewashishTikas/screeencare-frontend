'use client'

import { useState } from 'react'
import Link from 'next/link'
import Footer from '../_components/Footer'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

export default function ApplyTechnicianPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    city: '',
    pincode: '',
    address: '',
    skills: ['tempered_glass', 'flip_cover'],
    experienceYears: '1',
    toolsAvailable: '',
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const toggleSkill = (skillKey) => {
    setForm((prev) => {
      const exists = prev.skills.includes(skillKey)
      return {
        ...prev,
        skills: exists
          ? prev.skills.filter((s) => s !== skillKey)
          : [...prev.skills, skillKey],
      }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    if (form.skills.length === 0) {
      setErrorMsg('Please select at least Tempered Glass or Flip Cover.')
      return
    }

    try {
      setSubmitting(true)
      const res = await fetch(`${BACKEND_URL}/technician-applications`, {
        method: 'POST',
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
      setSubmitted(true)
    } catch (err) {
      setErrorMsg(err.message || 'Could not submit your application')
    } finally {
      setSubmitting(false)
    }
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
        {submitted ? (
          <div className="bg-white rounded-3xl border border-emerald-200 p-8 sm:p-10 text-center shadow-xs space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-3xl">
              ✓
            </div>
            <h2 className="text-2xl font-extrabold text-gray-900 m-0">
              Application Submitted!
            </h2>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              Thank you for applying to Apexguard. Our admin team will review your details and send a{' '}
              <span className="font-bold text-emerald-700">WhatsApp notification</span> to your mobile number once accepted or rejected.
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
        ) : (
          <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-xs">
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMsg && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm font-medium text-red-700">
                  {errorMsg}
                </div>
              )}

              {/* Service Specialization */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-700">
                  Applying For (Select one or both) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => toggleSkill('tempered_glass')}
                    className={`p-4 rounded-2xl border text-left cursor-pointer transition-all flex items-start gap-3 ${
                      form.skills.includes('tempered_glass')
                        ? 'border-[#4361EE] bg-blue-50/70 ring-1 ring-[#4361EE]'
                        : 'border-gray-200 bg-gray-50/50 hover:bg-gray-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={form.skills.includes('tempered_glass')}
                      className="mt-1 accent-[#4361EE]"
                    />
                    <div>
                      <div className="text-sm font-bold text-gray-900">Tempered Glass Installation</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        Dust-free alignment &amp; bubble-free screen protector fitting
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleSkill('flip_cover')}
                    className={`p-4 rounded-2xl border text-left cursor-pointer transition-all flex items-start gap-3 ${
                      form.skills.includes('flip_cover')
                        ? 'border-[#4361EE] bg-blue-50/70 ring-1 ring-[#4361EE]'
                        : 'border-gray-200 bg-gray-50/50 hover:bg-gray-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={form.skills.includes('flip_cover')}
                      className="mt-1 accent-[#4361EE]"
                    />
                    <div>
                      <div className="text-sm font-bold text-gray-900">Flip Cover Fitting</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        Case inspection, camera alignment &amp; doorstep delivery
                      </div>
                    </div>
                  </button>
                </div>
              </div>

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
                  Tools / Installation Kit Available
                </label>
                <input
                  type="text"
                  value={form.toolsAvailable}
                  onChange={(e) => setForm({ ...form, toolsAvailable: e.target.value })}
                  placeholder="e.g. Alignment tray, UV lamp, microfiber cloths, two-wheeler"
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
        )}
      </main>

      <Footer />
    </div>
  )
}
