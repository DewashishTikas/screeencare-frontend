'use client'

import { useEffect, useState } from 'react'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

export default function PaymentOtpModal({ open, email, onClose, onVerified }) {
  const [otp, setOtp] = useState('')
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const sendOtp = async () => {
    setSending(true)
    setError('')
    setInfo('')
    try {
      const res = await fetch(`${BACKEND_URL}/payments/send-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setCooldown(120)
        setInfo(`6-digit OTP sent to ${data.email || email || 'your email'}.`)
      } else {
        setError(data.error || 'Failed to send OTP.')
      }
    } catch {
      setError('Unable to reach server to send OTP.')
    } finally {
      setSending(false)
    }
  }

  useEffect(() => {
    if (!open) {
      setOtp('')
      setError('')
      setInfo('')
      setCooldown(0)
      return
    }
    sendOtp()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  if (!open) return null

  const handleVerify = async (e) => {
    e.preventDefault()
    setError('')
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit OTP sent to your email.')
      return
    }
    setVerifying(true)
    try {
      const res = await fetch(`${BACKEND_URL}/payments/verify-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: otp.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.verified) {
        onVerified?.()
      } else {
        setError(data.error || 'Invalid OTP. Please try again.')
      }
    } catch {
      setError('Unable to verify OTP. Please try again.')
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-[#DBEAFE] text-[#102A56] px-2.5 py-0.5 rounded-full mb-1.5">
              Payment Security
            </span>
            <h3 className="text-lg font-extrabold text-[#102A56] m-0">
              Verify Email OTP Before Payment
            </h3>
            <p className="text-xs text-slate-600 mt-1 mb-0">
              Enter the 6-digit OTP sent to <strong>{email || 'your email'}</strong> to proceed.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 bg-transparent border-none cursor-pointer font-bold"
            aria-label="Close OTP modal"
          >
            ×
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}
        {info && !error && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-[#102A56]">
            {info}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-3">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            autoFocus
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Enter 6-digit OTP"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-lg font-extrabold tracking-[0.4em] text-[#102A56] outline-none focus:border-[#2563EB]"
          />

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Valid for 5 minutes</span>
            <button
              type="button"
              disabled={cooldown > 0 || sending}
              onClick={sendOtp}
              className="font-bold text-[#2563EB] hover:underline bg-transparent border-none cursor-pointer disabled:text-slate-400 p-0"
            >
              {sending ? 'Sending...' : cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={verifying || sending || otp.trim().length !== 6}
              className="flex-1 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] disabled:opacity-50 text-xs font-bold text-white border-none cursor-pointer"
            >
              {verifying ? 'Verifying...' : 'Verify & Pay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
