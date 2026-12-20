import { NextResponse } from 'next/server'

const PUBLIC_FILE_REGEX = /\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm|woff2?|ttf|css|js|json|txt|xml|webmanifest)$/i

const SHARED_AUTH_PREFIXES = ['/auth']

function getHostname(request) {
  const forwardedHost = request.headers.get('x-forwarded-host')
  const hostHeader = forwardedHost || request.headers.get('host') || ''
  return hostHeader.split(',')[0].trim().split(':')[0].toLowerCase()
}

export function proxy(request) {
  const { pathname, search } = request.nextUrl

  // Skip Next.js internals, API routes, and static public files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname === '/manifest.webmanifest' ||
    PUBLIC_FILE_REGEX.test(pathname)
  ) {
    return NextResponse.next()
  }

  const hostname = getHostname(request)
  const isTechnicianHost =
    hostname === 'technician.apexguard.cv' ||
    hostname.startsWith('technician.')
  const isAdminHost =
    hostname === 'admin.apexguard.cv' ||
    hostname.startsWith('admin.')
  const isVendorHost =
    hostname === 'vendor.apexguard.cv' ||
    hostname.startsWith('vendor.')

  if (SHARED_AUTH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return NextResponse.next()
  }

  if (isTechnicianHost) {
    if (pathname === '/technician' || pathname.startsWith('/technician/')) {
      const stripped = pathname.slice('/technician'.length) || '/'
      return NextResponse.redirect(new URL(`${stripped}${search}`, request.url))
    }
    if (pathname === '/login' || pathname === '/signup') {
      return NextResponse.next()
    }
    const targetPath = pathname === '/' ? '/technician' : `/technician${pathname}`
    return NextResponse.rewrite(new URL(`${targetPath}${search}`, request.url))
  }

  if (isAdminHost) {
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      const stripped = pathname.slice('/admin'.length) || '/'
      return NextResponse.redirect(new URL(`${stripped}${search}`, request.url))
    }
    if (pathname === '/login' || pathname === '/signup') {
      return NextResponse.next()
    }
    const targetPath = pathname === '/' ? '/admin' : `/admin${pathname}`
    return NextResponse.rewrite(new URL(`${targetPath}${search}`, request.url))
  }

  if (
    (hostname === 'apexguard.cv' || hostname === 'www.apexguard.cv') &&
    (pathname === '/admin' || pathname.startsWith('/admin/'))
  ) {
    const stripped = pathname.slice('/admin'.length) || '/'
    return NextResponse.redirect(new URL(`${stripped}${search}`, 'https://admin.apexguard.cv'))
  }

  if (isVendorHost) {
    if (pathname === '/vendor' || pathname.startsWith('/vendor/')) {
      const stripped = pathname.slice('/vendor'.length) || '/'
      return NextResponse.redirect(new URL(`${stripped}${search}`, request.url))
    }
    const targetPath = pathname === '/' ? '/vendor' : `/vendor${pathname}`
    return NextResponse.rewrite(new URL(`${targetPath}${search}`, request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
