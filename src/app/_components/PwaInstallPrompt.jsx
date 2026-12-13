'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { usePathname } from 'next/navigation'

export default function PwaInstallPrompt() {
  const pathname = usePathname()
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [showBanner, setShowBanner] = useState(false)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return

    // Register service worker for PWA installability
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration errors in unsupported/dev environments
      })
    }

    // Skip prompt if already running as installed standalone app or dismissed this session
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    if (isStandalone) return

    try {
      if (sessionStorage.getItem('apexguard_pwa_dismissed') === '1') return
    } catch {}

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowBanner(true)
    }

    const handleAppInstalled = () => {
      setDeferredPrompt(null)
      setShowBanner(false)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return
    try {
      setInstalling(true)
      await deferredPrompt.prompt()
      const choiceResult = await deferredPrompt.userChoice
      if (choiceResult?.outcome === 'accepted') {
        setShowBanner(false)
      }
      setDeferredPrompt(null)
    } catch {
      // Ignore prompt errors
    } finally {
      setInstalling(false)
    }
  }

  const handleDismiss = () => {
    setShowBanner(false)
    try {
      sessionStorage.setItem('apexguard_pwa_dismissed', '1')
    } catch {}
  }

  if (pathname !== '/' || !showBanner || !deferredPrompt) return null

  return (
    <div
      role="region"
      aria-label="Install Apexguard App"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-[90] bg-white border border-gray-200 rounded-2xl shadow-2xl p-4 flex items-center gap-3.5 font-sans"
    >
      <div className="w-11 h-11 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
        <Image src="/logo.webp" alt="Apexguard" width={36} height={36} className="w-9 h-9 object-contain" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs sm:text-sm font-extrabold text-gray-900 m-0 leading-tight">
          Install Apexguard App
        </p>
        <p className="text-[11px] text-gray-500 m-0 mt-0.5 leading-snug">
          Quick doorstep booking &amp; order tracking from your home screen.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-semibold border-none cursor-pointer"
        >
          Later
        </button>
        <button
          type="button"
          disabled={installing}
          onClick={handleInstall}
          className="px-3.5 py-1.5 rounded-lg bg-[#4361EE] hover:bg-[#3451de] text-white text-xs font-bold border-none cursor-pointer disabled:opacity-60"
        >
          {installing ? 'Installing...' : 'Install'}
        </button>
      </div>
    </div>
  )
}
