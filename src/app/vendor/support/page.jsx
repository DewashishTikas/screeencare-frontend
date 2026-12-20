'use client'

import { useState } from 'react'
import { LifeBuoy, CheckCircle2, AlertCircle, UserCheck } from 'lucide-react'
import VendorShell from '../_components/VendorShell'
import { vendorFetch } from '../../_lib/vendorApi'

function SupportContent({ entitlements }) {
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setResult(null)
    setSubmitting(true)
    try {
      const res = await vendorFetch('/api/vendor/support', {
        method: 'POST',
        body: JSON.stringify({ subject, message }),
      })
      setResult(res)
      setSubject('')
      setMessage('')
    } catch (err) {
      setError(err.message || 'Failed to submit support ticket.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-zinc-950 m-0">Supplier Support</h1>
        <p className="text-sm text-zinc-500 mt-1 mb-0">
          Your active plan includes <strong>{entitlements?.supportTier || 'Standard'}</strong> support.
        </p>
      </div>

      {entitlements?.accountManager && (
        <div className="rounded-2xl bg-gradient-to-br from-[#172554] via-[#2746c9] to-[#4361EE] text-white p-5 flex items-center gap-3 border border-blue-500/30">
          <UserCheck className="h-5 w-5 text-blue-100 shrink-0" />
          <div className="text-xs sm:text-sm">
            <strong>Dedicated Account Manager Enabled:</strong> Your tickets receive priority routing to our senior supplier partnerships desk.
          </div>
        </div>
      )}

      {result && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Ticket <strong>{result.ticketId}</strong> created. {result.message}
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-4 shadow-2xs"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-zinc-900">
          <LifeBuoy className="h-4 w-4" />
          <span>Create Support Request</span>
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Subject *</label>
          <input
            required
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Product approval query, supply order dispatch"
            className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Message *</label>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe how our team can assist you..."
            className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-[#4361EE] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer"
        >
          {submitting ? 'Submitting...' : 'Submit Ticket'}
        </button>
      </form>
    </div>
  )
}

export default function VendorSupportPage() {
  return (
    <VendorShell>
      {({ entitlements }) => <SupportContent entitlements={entitlements} />}
    </VendorShell>
  )
}
