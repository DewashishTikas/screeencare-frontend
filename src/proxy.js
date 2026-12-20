import { NextResponse } from 'next/server'

const PUBLIC_FILE_REGEX = /\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm|woff2?|ttf|css|js|json|txt|xml|webmanifest)$/i

const SHARED_AUTH_PREFIXES = ['/login', '/signup', '/auth']
const VENDOR_PASSTHROUGH_PREFIXES = ['/business', '/pricing', '/cart', '/confirmed', '/track']

function getHostname(request) {
  const forwardedHost = request.headers.get('x-forwarded-host')
  const hostHeader = forwardedHost || request.headers.get('host') || ''
  return hostHeader.split(',')[0].trim().split(':')[0].toLowerCase()
}

export function proxy(request) {
  const { pathname, search } = request.nextUrl
  console.log("HOST:", request.nextUrl.hostname);
  console.log("PATH:", request.nextUrl.pathname);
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
    hostname === 'technician.apexguard.cv'
  const isAdminHost =
    hostname === 'admin.apexguard.cv'
  const isVendorHost =
    hostname === 'vendor.apexguard.cv'

  // Allow shared auth routes on any subdomain
  if (SHARED_AUTH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return NextResponse.next()
  }

  if (isTechnicianHost) {
    // Avoid double-prefixing internal /technician links
    if (pathname === '/technician' || pathname.startsWith('/technician/')) {
      return NextResponse.next()
    }
    const targetPath = pathname === '/' ? '/technician' : `/technician${pathname}`
    const rewriteUrl = new URL(`${targetPath}${search}`, request.url)
    return NextResponse.rewrite(rewriteUrl)
  }

  if (isAdminHost) {
    // Avoid double-prefixing internal /admin links
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      return NextResponse.next()
    }
    const targetPath = pathname === '/' ? '/admin' : `/admin${pathname}`
    const rewriteUrl = new URL(`${targetPath}${search}`, request.url)
    return NextResponse.rewrite(rewriteUrl)
  }

  if (isVendorHost) {
    if (VENDOR_PASSTHROUGH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
      return NextResponse.next()
    }
    const targetPath = pathname === '/' ? '/business' : `/business${pathname}`
    const rewriteUrl = new URL(`${targetPath}${search}`, request.url)
    return NextResponse.rewrite(rewriteUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
