'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '../../_context/AuthContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

export default function TechnicianProfilePage() {
  const router = useRouter()
  const { user, loading: authLoading, checkAuth, logout } = useAuth()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const isAuthorized = Boolean(user && (user.role === 'technician' || user.role === 'admin'))

  const loadProfile = useCallback(async () => {
    if (!isAuthorized) return
    try {
      setLoading(true)
      setError('')
      const res = await fetch(`${BACKEND_URL}/delivery/profile`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load profile')
      }
      const p = json.data || {}
      setName(p.name || '')
      setPhone(p.phone || '')
      setEmail(p.email || '')
    } catch (err) {
      setError(err.message || 'Could not load profile')
    } finally {
      setLoading(false)
    }
  }, [isAuthorized])

  useEffect(() => {
    if (!authLoading && isAuthorized) {
      const t = setTimeout(loadProfile, 0)
      return () => clearTimeout(t)
    }
    if (!authLoading && !isAuthorized) {
      const t = setTimeout(() => setLoading(false), 0)
      return () => clearTimeout(t)
    }
  }, [authLoading, isAuthorized, loadProfile])

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')

    const cleanedPhone = phone.trim()
    if (!cleanedPhone || cleanedPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit contact number.')
      return
    }

    try {
      setSaving(true)
      const res = await fetch(`${BACKEND_URL}/delivery/profile`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), phone: cleanedPhone }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update profile')
      }
      setPhone(json.data?.phone || cleanedPhone)
      setName(json.data?.name || name)
      setSuccessMsg('Contact number saved! You will now receive job assignment notifications.')
      await checkAuth()
    } catch (err) {
      setError(err.message || 'Could not save profile')
    } finally {
      setSaving(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#4361EE] flex items-center justify-center text-2xl font-bold">
          👤
        </div>
        <h1 className="text-xl font-extrabold text-gray-900 m-0">Technician Profile</h1>
        <p className="text-sm text-gray-500 max-w-xs m-0">
          Please sign in with your technician account to manage your profile and contact number.
        </p>
        <Link
          href="/login?next=/technician/profile"
          className="px-6 py-3 rounded-xl bg-[#4361EE] text-white text-sm font-bold no-underline hover:bg-[#3451de]"
        >
          Sign In as Technician
        </Link>
      </div>
    )
  }

  const hasContactNo = Boolean(phone && phone.trim().length > 0)

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50 pb-20">
      <header className="bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div>
          <span className="text-[11px] font-medium text-gray-400 block leading-tight">
            Technician Portal
          </span>
          <h1 className="text-base font-extrabold text-gray-900 m-0 mt-0.5">My Profile</h1>
        </div>
        <Link
          href="/technician"
          className="text-xs font-bold text-[#4361EE] no-underline"
        >
          ← Back to Jobs
        </Link>
      </header>

      <main className="p-4 space-y-4 flex-1">
        {loading ? (
          <div className="py-12 text-center text-sm text-gray-400">Loading profile...</div>
        ) : (
          <>
            {!hasContactNo && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1"
              >
                <div className="font-extrabold flex items-center gap-1.5">
                  <span>⚠️</span>
                  <span>Notification Disclaimer</span>
                </div>
                <p className="m-0 leading-relaxed">
                  Your contact number is not set. <strong>You will not receive notifications</strong> for new job assignments until you add and save your contact number below.
                </p>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                ✓ {successMsg}
              </div>
            )}

            <form
              onSubmit={handleSave}
              className="bg-white rounded-2xl border border-gray-200/90 p-5 space-y-4 shadow-2xs"
            >
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm focus:border-[#4361EE] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Contact Number (for Job Notifications) *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm focus:border-[#4361EE] outline-none"
                />
                <p className="text-[11px] text-gray-500 mt-1 mb-0">
                  Used for WhatsApp &amp; call notifications when orders are assigned to you.
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white font-bold text-sm border-none cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Contact Number'}
              </button>
            </form>

            <button
              type="button"
              onClick={async () => {
                await logout()
                router.push('/login?next=/technician')
              }}
              className="w-full py-3 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 font-bold text-sm cursor-pointer flex items-center justify-center gap-2 transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Sign Out</span>
            </button>
          </>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 flex z-40">
        <Link
          href="/technician"
          className="flex-1 py-3 text-xs font-bold text-center text-gray-500 hover:text-gray-900 no-underline"
        >
          🛠️ My Jobs
        </Link>
        <Link
          href="/technician/earnings"
          className="flex-1 py-3 text-xs font-bold text-center text-gray-500 hover:text-gray-900 no-underline"
        >
          💰 Earnings
        </Link>
        <Link
          href="/technician/profile"
          className="flex-1 py-3 text-xs font-bold text-center text-[#4361EE] no-underline"
        >
          👤 Profile
        </Link>
      </nav>
    </div>
  )
}
