'use client'

import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '../_context/AuthContext'
import { useCart } from '../_context/CartContext'
import Image from 'next/image'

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
      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-1.5 sm:gap-2.5 bg-transparent border-none cursor-pointer p-0 text-left no-underline shrink-0"
        >
          <Image
            src="/logo.webp"
            alt="Apexguard"
            width={60}
            height={60}
            className="shrink-0 w-9 sm:w-[60px] h-auto"
          />
          <span className="text-sm sm:text-lg font-bold text-gray-900 tracking-tight whitespace-nowrap">Apexguard</span>
        </Link>

        {/* Nav Links */}
        <ul className="hidden md:flex list-none m-0 p-0 items-center gap-8">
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
              href="/contact"
              className="no-underline text-gray-500 text-[15px] font-[450] hover:text-gray-900 transition-colors flex items-center gap-1.5"
            >
              <span>Contact us</span>
            </Link>
          </li>
        </ul>

        {/* Actions (Sign in or Profile & Order Track) */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {mounted && !loading && user ? (
            <>
              {/* Cart Icon & Badge */}
              <Link
                href="/cart"
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 transition-colors no-underline"
                aria-label="Shopping cart"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#4361EE] text-white text-[10px] font-bold flex items-center justify-center">
                    {itemCount}
                  </span>
                )}
              </Link>

              {/* Book Installation CTA */}
              <Link
                href="/#book-installation"
                onClick={handleBookInstallationClick}
                className="inline-flex items-center px-3 sm:px-5 py-1.5 sm:py-2.5 bg-[#4361EE] text-white rounded-3xl text-xs sm:text-sm font-medium hover:bg-[#3451de] hover:-translate-y-0.5 transition-all shadow-[0_2px_8px_rgba(67,97,238,0.25)] border-none cursor-pointer no-underline whitespace-nowrap"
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

                      <Link
                        href="/technician"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 transition-colors no-underline"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                        </svg>
                        <span>Technician Portal</span>
                      </Link>

                      {user.role === 'admin' && (
                        <Link
                          href="/admin"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-50 transition-colors no-underline"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="3" width="7" height="7" rx="1" />
                            <rect x="14" y="3" width="7" height="7" rx="1" />
                            <rect x="3" y="14" width="7" height="7" rx="1" />
                            <rect x="14" y="14" width="7" height="7" rx="1" />
                          </svg>
                          <span>Admin Dashboard</span>
                        </Link>
                      )}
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
                className="inline-flex items-center px-3 sm:px-5 py-1.5 sm:py-2.5 bg-[#4361EE] text-white rounded-3xl text-xs sm:text-sm font-medium hover:bg-[#3451de] hover:-translate-y-0.5 transition-all shadow-[0_2px_8px_rgba(67,97,238,0.25)] border-none cursor-pointer no-underline whitespace-nowrap"
              >
                Book installation
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
