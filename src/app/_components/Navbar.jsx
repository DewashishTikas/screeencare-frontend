'use client'

import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '../_context/AuthContext'
import { useCart } from '../_context/CartContext'
import { getVendorPortalUrl } from '../_lib/vendorRouting'
import Image from 'next/image'

function getSubdomainPortalUrl(subdomain, localPath) {
  if (typeof window === 'undefined') return localPath
  const { protocol, hostname, port } = window.location
  const portPart = port ? `:${port}` : ''
  const lowerHost = hostname.toLowerCase()
  if (lowerHost.startsWith(`${subdomain}.`)) return '/'
  if (lowerHost === 'apexguard.cv' || lowerHost.endsWith('.apexguard.cv')) {
    return `${protocol}//${subdomain}.apexguard.cv${portPart}/`
  }
  return localPath
}

export default function Navbar() {
  const router = useRouter()
  const pathname = usePathname()
  const isHomePage = pathname === '/'
  const { user, logout, loading } = useAuth()
  const { itemCount } = useCart()
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const dropdownRef = useRef(null)

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleNavClick = (anchorId) => {
    if (!isHomePage) {
      router.push(`/#${anchorId}`)
    } else {
      const el = document.getElementById(anchorId)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleBookInstallationClick = (e) => {
    if (isHomePage) {
      e.preventDefault()
      const el = document.getElementById('book-installation')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
        window.history.pushState(null, '', '#book-installation')
      }
    }
  }

  const handleCartNavClick = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('screencare:cart-nav-click'))
    }
  }

  // Get user initials for avatar
  const getInitials = (name) => {
    if (!name) return 'U'
    return name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
  }

  return (
    <nav className="w-full bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-[0_1px_3px_rgba(0,0,0,0.03)] font-sans">
      <div className="max-w-[1200px] mx-auto px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-1 sm:gap-2.5 bg-transparent border-none cursor-pointer p-0 text-left no-underline shrink-0"
        >
          <Image
            src="/logo.webp"
            alt="Apexguard"
            width={60}
            height={60}
            className="shrink-0 w-7 sm:w-[60px] h-auto"
          />
          <span className="text-xs sm:text-lg font-bold text-gray-900 tracking-tight whitespace-nowrap">Apexguard</span>
        </Link>

        {/* Nav Links */}
        <ul className="hidden lg:flex list-none m-0 p-0 items-center gap-8">
          <li>
            <button
              type="button"
              onClick={() => handleNavClick('how-it-works')}
              className="bg-transparent border-none cursor-pointer text-gray-500 text-[15px] font-[450] hover:text-gray-900 transition-colors p-0"
            >
              How it works
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => handleNavClick('product-categories')}
              className="bg-transparent border-none cursor-pointer text-gray-500 text-[15px] font-[450] hover:text-gray-900 transition-colors p-0"
            >
              Our products
            </button>
          </li>
          <li>
            <Link
              href="/about"
              className="no-underline text-gray-500 text-[15px] font-[450] hover:text-gray-900 transition-colors flex items-center gap-1.5"
            >
              <span>About us</span>
            </Link>
          </li>
          <li>
            <Link
              href="/pricing"
              className="no-underline text-gray-500 text-[15px] font-[450] hover:text-gray-900 transition-colors flex items-center gap-1.5"
            >
              <span>Pricing</span>
            </Link>
          </li>
          <li>
            <Link
              href="/careers"
              className="no-underline text-gray-500 text-[15px] font-[450] hover:text-gray-900 transition-colors flex items-center gap-1.5"
            >
              <span>Careers</span>
            </Link>
          </li>
          <li>
            <Link
              href="/contact"
              className="no-underline text-gray-500 text-[15px] font-[450] hover:text-gray-900 transition-colors flex items-center gap-1.5"
            >
              <span>Contact us</span>
            </Link>
          </li>
        </ul>

        {/* Actions (Sign in or Profile & Order Track) */}
        <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
          {mounted && !loading && user ? (
            <>
              {/* Cart Icon & Badge */}
              <Link
                href="/cart"
                onClick={handleCartNavClick}
                className="relative hidden md:inline-flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 transition-colors no-underline shrink-0"
                aria-label="Shopping cart"
              >
                <svg width="16" height="16" className="sm:w-[18px] sm:h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] sm:min-w-[18px] sm:h-[18px] px-1 rounded-full bg-[#4361EE] text-white text-[9px] sm:text-[10px] font-bold flex items-center justify-center">
                    {itemCount}
                  </span>
                )}
              </Link>

              {/* Book Installation CTA */}
              <Link
                href="/#book-installation"
                onClick={handleBookInstallationClick}
                className="inline-flex items-center px-2.5 sm:px-5 py-1.5 sm:py-2.5 bg-[#4361EE] text-white rounded-3xl text-[11px] sm:text-sm font-medium hover:bg-[#3451de] hover:-translate-y-0.5 transition-all shadow-[0_2px_8px_rgba(67,97,238,0.25)] border-none cursor-pointer no-underline whitespace-nowrap"
              >
                Book installation
              </Link>

              {/* User Profile Icon & Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-[#4361EE]/30 hover:border-[#4361EE] transition-all bg-blue-50 text-[#4361EE] font-bold text-xs sm:text-sm overflow-hidden cursor-pointer shadow-xs"
                  aria-label="User account menu"
                >
                  {user.picture ? (
                    <Image
                      src={user.picture}
                      alt={user.name || 'User'}
                      width={40}
                      height={40}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                  ) : (
                    <span>{getInitials(user.name)}</span>
                  )}
                </button>

                {/* Dropdown Menu */}
                {dropdownOpen && (
                  <div className="absolute right-0 mt-2.5 w-64 bg-white rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.12)] border border-gray-200/90 py-2.5 z-50 animate-fadeIn font-sans">
                    {/* User Info Header */}
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 text-[#4361EE] flex items-center justify-center font-bold text-sm shrink-0">
                        {user.picture ? (
                          <Image
                            src={user.picture}
                            alt=""
                            width={40}
                            height={40}
                            className="w-full h-full object-cover rounded-full"
                            unoptimized
                          />
                        ) : (
                          getInitials(user.name)
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-gray-900 truncate m-0 leading-tight">
                          {user.name || 'Apexguard User'}
                        </p>
                        <p className="text-xs text-gray-500 truncate m-0 mt-0.5">
                          {user.email}
                        </p>
                        {user.role && (
                          <span className="inline-block mt-1 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#4361EE] border border-blue-100">
                            {user.role}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Links */}
                    <div className="py-1">
                      {user.role === 'admin' && (
                        <a
                          href={getSubdomainPortalUrl('admin', '/admin')}
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#4361EE] hover:bg-blue-50/60 transition-colors no-underline"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#4361EE]">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          </svg>
                          <span>Admin Portal</span>
                        </a>
                      )}
                      {(user.role === 'delivery_partner' || user.role === 'technician') && (
                        <a
                          href={getSubdomainPortalUrl('technician', '/technician')}
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#4361EE] hover:bg-blue-50/60 transition-colors no-underline"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#4361EE]">
                            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                          </svg>
                          <span>Technician Portal</span>
                        </a>
                      )}
                      {(user.role === 'vendor' || user.role === 'business') && (
                        <a
                          href={getVendorPortalUrl('/dashboard')}
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#4361EE] hover:bg-blue-50/60 transition-colors no-underline"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#4361EE]">
                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                            <polyline points="9 22 9 12 15 12 15 22" />
                          </svg>
                          <span>Vendor Portal</span>
                        </a>
                      )}
                      <Link
                        href="/track"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors no-underline"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                        </svg>
                        <span>Track Order</span>
                      </Link>
                    </div>

                    {/* Divider & Sign Out */}
                    <div className="pt-1 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false)
                          logout()
                          router.push('/login')
                        }}
                        className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors bg-transparent border-none cursor-pointer"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                          <polyline points="16 17 21 12 16 7" />
                          <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Not logged in: show Sign in & Book Installation */}
              <Link
                href="/login"
                className="text-xs sm:text-sm font-semibold text-gray-600 hover:text-gray-950 transition-colors bg-transparent border-none cursor-pointer no-underline whitespace-nowrap"
              >
                Sign in
              </Link>

              <Link
                href="/#book-installation"
                onClick={handleBookInstallationClick}
                className="inline-flex items-center px-2.5 sm:px-5 py-1.5 sm:py-2.5 bg-[#4361EE] text-white rounded-3xl text-[11px] sm:text-sm font-medium hover:bg-[#3451de] hover:-translate-y-0.5 transition-all shadow-[0_2px_8px_rgba(67,97,238,0.25)] border-none cursor-pointer no-underline whitespace-nowrap"
              >
                Book installation
              </Link>
            </>
          )}

          {/* Mobile / Tablet Menu Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 cursor-pointer shrink-0"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Sidebar Drawer (portaled to body so backdrop-blur covers the full page) */}
      {mounted &&
        mobileMenuOpen &&
        createPortal(
          <div
            className="lg:hidden fixed inset-0 z-[100] flex bg-black/45 backdrop-blur-md"
            onClick={() => setMobileMenuOpen(false)}
          >
          <aside
            className="w-72 max-w-[85vw] h-screen bg-white shadow-2xl p-5 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 no-underline"
                >
                  <Image src="/logo.webp" alt="Apexguard" width={36} height={36} className="w-9 h-auto" />
                  <span className="text-base font-bold text-gray-900">Apexguard</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center border-none cursor-pointer text-lg leading-none"
                >
                  ×
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    handleNavClick('how-it-works')
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-transparent border-none text-sm font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                  How it works
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    handleNavClick('product-categories')
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-transparent border-none text-sm font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                  Our products
                </button>
                <Link
                  href="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-100 no-underline"
                >
                  About us
                </Link>
                <Link
                  href="/pricing"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-100 no-underline"
                >
                  Pricing
                </Link>
                <Link
                  href="/careers"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-100 no-underline"
                >
                  Careers
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-100 no-underline"
                >
                  Contact us
                </Link>
                {mounted && !loading && user && (
                  <>
                    {user.role === 'admin' && (
                      <a
                        href={getSubdomainPortalUrl('admin', '/admin')}
                        onClick={() => setMobileMenuOpen(false)}
                        className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#4361EE] bg-blue-50/70 hover:bg-blue-100/70 no-underline"
                      >
                        Admin Portal
                      </a>
                    )}
                    {(user.role === 'delivery_partner' || user.role === 'technician') && (
                      <a
                        href={getSubdomainPortalUrl('technician', '/technician')}
                        onClick={() => setMobileMenuOpen(false)}
                        className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#4361EE] bg-blue-50/70 hover:bg-blue-100/70 no-underline"
                      >
                        Technician Portal
                      </a>
                    )}
                    {(user.role === 'vendor' || user.role === 'business') && (
                      <a
                        href={getVendorPortalUrl('/dashboard')}
                        onClick={() => setMobileMenuOpen(false)}
                        className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#4361EE] bg-blue-50/70 hover:bg-blue-100/70 no-underline"
                      >
                        Vendor Portal
                      </a>
                    )}
                    <Link
                      href="/track"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-100 no-underline"
                    >
                      Track Order
                    </Link>
                    <Link
                      href="/cart"
                      onClick={() => {
                        setMobileMenuOpen(false)
                        handleCartNavClick()
                      }}
                      className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-100 no-underline flex items-center justify-between"
                    >
                      <span>Shopping Cart</span>
                      {itemCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#4361EE] text-white text-xs font-bold">
                          {itemCount}
                        </span>
                      )}
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 space-y-2.5">
              <Link
                href="/#book-installation"
                onClick={(e) => {
                  setMobileMenuOpen(false)
                  handleBookInstallationClick(e)
                }}
                className="block w-full text-center px-4 py-3 rounded-xl bg-[#4361EE] text-white text-sm font-bold no-underline"
              >
                Book installation
              </Link>
              {mounted && !loading && user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    logout()
                    router.push('/login')
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-600 text-xs font-bold cursor-pointer"
                >
                  Sign out
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold no-underline"
                >
                  Sign in
                </Link>
              )}
            </div>
          </aside>
        </div>,
        document.body
      )}
    </nav>
  )
}
