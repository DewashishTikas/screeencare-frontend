'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Footer from '../_components/Footer'
import { fetchCmsSection, submitCareerApplication } from '../_lib/cmsApi'

const OPENINGS = [
  {
    id: 'field-tech',
    title: 'Certified Doorstep Installation Technician',
    type: 'Full-Time / Part-Time',
    location: 'Multiple Cities (On-Field)',
    summary:
      'Perform bubble-free tempered glass, flip cover, and skin installations at customer doorsteps.',
    isTechnicianPortal: true,
  },
  {
    id: 'ops-coordinator',
    title: 'Operations & Dispatch Coordinator',
    type: 'Full-Time',
    location: 'Remote / Hybrid',
    summary:
      'Coordinate technician schedules, manage regional inventory levels, and ensure timely doorstep deliveries.',
  },
  {
    id: 'b2b-growth',
    title: 'B2B Retail Partnerships Associate',
    type: 'Full-Time',
    location: 'Hybrid',
    summary:
      'Onboard mobile accessory stores and retail partners onto ApexGuard Business bulk ordering.',
  },
  {
    id: 'frontend-intern',
    title: 'Software Engineering Intern (Next.js / Node.js)',
    type: 'Internship (3–6 Months)',
    location: 'Remote',
    summary:
      'Work with our engineering team on storefront performance, admin dashboards, and order workflows.',
  },
]

export default function CareersPage() {
  const [openings, setOpenings] = useState(OPENINGS)
  const [heading, setHeading] = useState('Build the Future of Doorstep Device Care')
  const [subheading, setSubheading] = useState(
    'Explore full-time roles, internship opportunities, and field technician openings across our growing network.'
  )
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: OPENINGS[1].title,
    portfolioUrl: '',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    let active = true
    fetchCmsSection('careers', null).then((data) => {
      if (!active || !data) return
      if (data.heading) setHeading(data.heading)
      if (data.subheading) setSubheading(data.subheading)
      if (Array.isArray(data.openings) && data.openings.length > 0) {
        const mapped = data.openings
          .filter((j) => j.isActive !== false)
          .map((j, idx) => ({
            id: j.id || `job-${idx}`,
            title: j.title || 'Open Role',
            type: j.type || 'Full-Time',
            location: j.location || 'Remote / Hybrid',
            summary: j.description || j.summary || '',
            isTechnicianPortal: Boolean(j.isTechnicianPortal),
          }))
        if (mapped.length > 0) {
          setOpenings(mapped)
          const firstFormRole = mapped.find((j) => !j.isTechnicianPortal) || mapped[0]
          setForm((prev) => ({ ...prev, role: firstFormRole.title }))
        }
      }
    })
    return () => {
      active = false
    }
  }, [])

  const handleApplyClick = (roleTitle) => {
    setForm((prev) => ({ ...prev, role: roleTitle }))
    const el = document.getElementById('careers-application-form')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    if (!form.fullName.trim() || !form.email.trim() || !form.phone.trim()) {
      setErrorMsg('Please fill in your full name, email address, and phone number.')
      return
    }
    setSubmitting(true)
    try {
      const matchedJob = openings.find((j) => j.title === form.role)
      await submitCareerApplication({
        jobId: matchedJob?.id || '',
        jobTitle: form.role,
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        portfolioUrl: form.portfolioUrl,
        coverNote: form.message,
      })
      setSubmitted(true)
      const firstFormRole = openings.find((j) => !j.isTechnicianPortal) || openings[0]
      setForm({
        fullName: '',
        email: '',
        phone: '',
        role: firstFormRole?.title || '',
        portfolioUrl: '',
        message: '',
      })
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit application. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      {/* Hero Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Careers at ApexGuard
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            {heading}
          </h1>
          <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto">
            {subheading}
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[1140px] w-full mx-auto px-6 py-12 space-y-12">
        {/* Current Openings */}
        <section className="space-y-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 m-0">
              Current Openings &amp; Internships
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 mb-0">
              Join our operations, engineering, partnerships, or field technician teams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {openings.map((job) => (
              <div
                key={job.id}
                className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#4361EE]">
                      {job.type}
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      {job.location}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-gray-900 m-0">
                    {job.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                    {job.summary}
                  </p>
                </div>

                <div>
                  {job.isTechnicianPortal ? (
                    <Link
                      href="/apply-technician"
                      className="inline-block px-4 py-2 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs font-bold no-underline"
                    >
                      Apply via Technician Portal →
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleApplyClick(job.title)}
                      className="px-4 py-2 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs font-bold border-none cursor-pointer"
                    >
                      Apply for this Role →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Online Application Form */}
        <section
          id="careers-application-form"
          className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 sm:p-8 max-w-2xl mx-auto"
        >
          <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 m-0">
            Online Application Form
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 mb-6">
            Interested in a role or internship? Submit your details below and our hiring team will reach out.
          </p>

          {submitted ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
              <div className="text-2xl">✓</div>
              <h3 className="text-base font-extrabold text-emerald-900 m-0">
                Application Received!
              </h3>
              <p className="text-xs sm:text-sm text-emerald-800 m-0">
                Thank you for applying to ApexGuard. Our hiring team will review your profile and get in touch soon.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold border-none cursor-pointer"
              >
                Submit Another Application
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Your full name"
                    className="w-full h-10 px-3.5 rounded-xl border border-gray-300 text-sm outline-none focus:border-[#4361EE]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Email *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3.5 rounded-xl border border-gray-300 text-sm outline-none focus:border-[#4361EE]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Phone Number *</label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="w-full h-10 px-3.5 rounded-xl border border-gray-300 text-sm outline-none focus:border-[#4361EE]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Role / Internship</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm outline-none focus:border-[#4361EE] bg-white"
                  >
                    {openings.filter((j) => !j.isTechnicianPortal).map((j) => (
                      <option key={j.id} value={j.title}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Resume / LinkedIn / Portfolio URL (Optional)
                </label>
                <input
                  type="url"
                  value={form.portfolioUrl}
                  onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full h-10 px-3.5 rounded-xl border border-gray-300 text-sm outline-none focus:border-[#4361EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Why do you want to join ApexGuard?
                </label>
                <textarea
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us about your relevant experience or skills..."
                  className="w-full p-3.5 rounded-xl border border-gray-300 text-sm outline-none focus:border-[#4361EE] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-sm font-bold border-none cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </form>
          )}
        </section>
      </main>

      <Footer />
    </div>
  )
}
