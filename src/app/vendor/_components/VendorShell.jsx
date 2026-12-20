'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Boxes,
  ShoppingBag,
  BarChart3,
  Building2,
  CreditCard,
  LifeBuoy,
  LogOut,
  Bell,
  Menu,
  X,
  Loader2,
} from 'lucide-react'
import { useAuth } from '../../_context/AuthContext'
import { vendorFetch } from '../../_lib/vendorApi'
import { onboardingStepToPath, vendorPath } from '../../_lib/vendorRouting'
import {
  getVendorEntitlements,
  VERIFICATION_STATUS_META,
} from '../../_lib/vendorEntitlements'

const SIDEBAR_ITEMS = [
  { label: 'Overview', subPath: '/dashboard', icon: LayoutDashboard },
  { label: 'Products', subPath: '/products', icon: Package },
  { label: 'Add Product', subPath: '/products?add=1', icon: PlusCircle },
  { label: 'Inventory', subPath: '/inventory', icon: Boxes },
  { label: 'Supply Orders', subPath: '/orders', icon: ShoppingBag },
  { label: 'Analytics', subPath: '/analytics', icon: BarChart3 },
  { label: 'Profile & Billing', subPath: '/settings', icon: CreditCard },
  { label: 'Support', subPath: '/support', icon: LifeBuoy },
]

export default function VendorShell({ children }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, loading: authLoading, logout } = useAuth()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [state, setState] = useState({
    loading: true,
    vendor: null,
    subscription: null,
    entitlements: null,
  })

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.replace(vendorPath('/login'))
      return
    }

    let active = true
    ;(async () => {
      try {
        const res = await vendorFetch('/api/vendor/onboarding-state')
        if (!active) return
        if (res.nextStep !== 'DASHBOARD') {
          router.replace(onboardingStepToPath(res.nextStep))
          return
        }
        const ent =
          res.entitlements ||
          getVendorEntitlements(res.vendor?.subscriptionPlan || 'starter')
        setState({
          loading: false,
          vendor: res.vendor,
          subscription: res.subscription,
          entitlements: ent,
        })
      } catch {
        if (active) router.replace(vendorPath('/business-details'))
      }
    })()

    return () => {
      active = false
    }
  }, [authLoading, user, router])

  const handleLogout = async () => {
    await logout()
    router.replace(vendorPath('/login'))
  }

  if (authLoading || state.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f5f7]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-zinc-600">
          <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
          <span>Loading Vendor Portal...</span>
        </div>
      </div>
    )
  }

  const { vendor, subscription, entitlements } = state
  const verMeta =
    VERIFICATION_STATUS_META[vendor?.verificationStatus || 'APPROVED'] ||
    VERIFICATION_STATUS_META.APPROVED

  const isNavActive = (subPath) => {
    const cleanSub = subPath.split('?')[0]
    return (
      pathname === cleanSub ||
      pathname === `/vendor${cleanSub}` ||
      (cleanSub !== '/dashboard' && pathname.startsWith(`/vendor${cleanSub}/`))
    )
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between py-5 px-3">
      <div>
        <Link
          href={vendorPath('/dashboard')}
          className="flex items-center gap-2.5 px-3 mb-7 no-underline"
        >
          <Image
            src="/logo.webp"
            alt="ApexGuard"
            width={36}
            height={36}
            className="w-9 h-9 object-contain shrink-0"
          />
          <div>
            <span className="text-sm font-extrabold text-zinc-950 block leading-tight">
              ApexGuard
            </span>
            <span className="text-[11px] font-semibold text-[#4361EE] block">
              Vendor Portal
            </span>
          </div>
        </Link>

        <nav className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon
            const active = isNavActive(item.subPath) && !item.subPath.includes('?')
            return (
              <Link
                key={item.label}
                href={vendorPath(item.subPath)}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium no-underline transition-colors ${
                  active
                    ? 'bg-[#4361EE] text-white shadow-xs'
                    : 'text-zinc-600 hover:bg-blue-50/70 hover:text-[#4361EE]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-zinc-400'}`} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold text-rose-600 hover:bg-rose-50 bg-transparent border-none cursor-pointer w-full text-left"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        <span>Logout</span>
      </button>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#f4f5f7] flex font-sans text-zinc-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block sticky top-0 h-screen w-60 shrink-0 bg-white border-r border-zinc-200 overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-64 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end p-2">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-zinc-500 bg-transparent border-none cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 bg-transparent border-none cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="truncate">
              <div className="text-sm sm:text-base font-extrabold text-zinc-950 truncate">
                {vendor?.businessName || 'Supplier Account'}
              </div>
            </div>
            <span
              className={`hidden sm:inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${verMeta.badgeClass}`}
            >
              {verMeta.label}
            </span>
            <span className="inline-flex items-center rounded-full bg-[#4361EE] px-2.5 py-0.5 text-[11px] font-bold text-white">
              {entitlements?.name || 'Starter'} Plan
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={vendorPath('/orders')}
              className="rounded-full p-2 text-zinc-500 hover:bg-blue-50 hover:text-[#4361EE] no-underline"
              title="Supply Notifications"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <Link
              href={vendorPath('/settings')}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4361EE] text-xs font-bold text-white no-underline"
              title={user?.name || 'Profile'}
            >
              {(user?.name || 'V').slice(0, 2).toUpperCase()}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {typeof children === 'function'
            ? children({ vendor, subscription, entitlements })
            : children}
        </main>
      </div>
    </div>
  )
}
