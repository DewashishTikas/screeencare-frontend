'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Footer from '../_components/Footer'
import { fetchCmsSection } from '../_lib/cmsApi'

export default function ContactPage() {
  const [cms, setCms] = useState(null)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    topic: 'Order & Installation Support',
    message: '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    let active = true
    fetchCmsSection('contact', null).then((data) => {
      if (active && data) setCms(data)
    })
    return () => {
      active = false
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setErrorMsg('Please fill in your name, email address, and message.')
      return
    }
    setSubmitting(true)
    await new Promise((resolve) => setTimeout(resolve, 450))
    setSubmitting(false)
    setSubmitted(true)
    setForm({
      name: '',
      email: '',
      phone: '',
      topic: 'Order & Installation Support',
      message: '',
    })
  }

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      {/* Hero Header */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-14 text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            Contact Apexguard
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            {cms?.heading || "We're here to help with your device care"}
          </h1>
          <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto">
            {cms?.subheading ||
              'Questions about doorstep installation, order tracking, bulk business orders, or offers? Reach out and our support team will respond promptly.'}
          </p>
          {cms && (cms.email || cms.phone || cms.supportHours) && (
            <div className="pt-2 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-gray-600">
              {cms.email && <span>Email: <strong>{cms.email}</strong></span>}
              {cms.phone && <span>Phone: <strong>{cms.phone}</strong></span>}
              {cms.supportHours && <span>Hours: <strong>{cms.supportHours}</strong></span>}
            </div>
          )}
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-[1140px] w-full mx-auto px-6 py-12">
        <div >
       
          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-xs">
            <h2 className="text-xl font-extrabold text-gray-900 mb-1">Send us a message</h2>
            <p className="text-xs sm:text-sm text-gray-500 mb-6">
              Fill out the form below and our team will get back to you within 24 hours.
            </p>

            {submitted && (
              <div className="mb-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                <span className="text-emerald-600 text-lg leading-none mt-0.5">✓</span>
                <div className="text-xs sm:text-sm text-emerald-900">
                  <p className="font-bold m-0">Message received!</p>
                  <p className="mt-0.5 mb-0 text-emerald-700">
                    Thank you for contacting Apexguard. Our support team will reach out shortly.
                  </p>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="mb-5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm font-medium text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE] focus:ring-2 focus:ring-[#4361EE]/15"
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
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE] focus:ring-2 focus:ring-[#4361EE]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE] focus:ring-2 focus:ring-[#4361EE]/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                    Topic
                  </label>
                  <select
                    value={form.topic}
                    onChange={(e) => setForm({ ...form, topic: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#4361EE] focus:ring-2 focus:ring-[#4361EE]/15"
                  >
                    <option value="Order & Installation Support">Order &amp; Installation Support</option>
                    <option value="Business & Bulk Orders">Business &amp; Bulk Orders</option>
                    <option value="Offers & Free Stickers">Offers &amp; Free Stickers</option>
                    <option value="Feedback & Suggestions">Feedback &amp; Suggestions</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-700 mb-1.5">
                  Message *
                </label>
                <textarea
                  required
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us how we can help you..."
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#4361EE] focus:ring-2 focus:ring-[#4361EE]/15"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#4361EE] hover:bg-[#3651d4] text-white text-sm font-bold border-none cursor-pointer transition-colors shadow-sm disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
