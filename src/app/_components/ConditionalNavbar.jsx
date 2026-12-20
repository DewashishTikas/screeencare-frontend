'use client'

import { useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import Navbar from './Navbar'

const emptySubscribe = () => () => {}

export default function ConditionalNavbar() {
  const pathname = usePathname()
  const hostname = useSyncExternalStore(
    emptySubscribe,
    () => (typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : ''),
    () => ''
  )

  // Hide the landing page navbar on admin, technician portal, login, signup, and auth routes
  const isAuthPage =
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname.startsWith('/auth')
  const isAdmin = pathname.startsWith('/admin') || hostname.startsWith('admin.')
  const isTechnician = pathname.startsWith('/technician') || hostname.startsWith('technician.')
  const isVendor = pathname.startsWith('/vendor') || hostname.startsWith('vendor.')

  if (isAdmin || isAuthPage || isTechnician || isVendor) return null

  return (
    <header className="sticky top-0 z-50 w-full">
      <Navbar />
    </header>
  )
}
