/**
 * Environment-aware routing helpers for ApexGuard Vendor Portal.
 * Production: vendor.apexguard.cv/<route>
 * Development: localhost:3000/vendor/<route>
 */

export function isVendorHost() {
  if (typeof window === 'undefined') return false
  return window.location.hostname.toLowerCase().startsWith('vendor.')
}

export function vendorPath(subPath = '/') {
  const normalized = subPath.startsWith('/') ? subPath : `/${subPath}`
  if (isVendorHost()) {
    return normalized
  }
  return normalized === '/' ? '/vendor' : `/vendor${normalized}`
}

export function getVendorPortalUrl(subPath = '/') {
  const normalized = subPath.startsWith('/') ? subPath : `/${subPath}`
  if (typeof window === 'undefined') return normalized

  const envVendorUrl = process.env.NEXT_PUBLIC_VENDOR_URL
  if (envVendorUrl && !window.location.hostname.includes('localhost')) {
    return `${envVendorUrl.replace(/\/$/, '')}${normalized}`
  }

  const { protocol, hostname, port } = window.location
  const portPart = port ? `:${port}` : ''
  const lowerHost = hostname.toLowerCase()

  if (lowerHost.startsWith('vendor.')) {
    return normalized
  }
  if (lowerHost === 'apexguard.cv' || lowerHost.endsWith('.apexguard.cv')) {
    return `${protocol}//vendor.apexguard.cv${portPart}${normalized}`
  }
  return normalized === '/' ? '/vendor' : `/vendor${normalized}`
}

export function onboardingStepToPath(nextStep) {
  switch (nextStep) {
    case 'BUSINESS_DETAILS':
      return vendorPath('/business-details')
    case 'VERIFICATION':
      return vendorPath('/verification')
    case 'SUBSCRIPTION':
      return vendorPath('/subscription')
    case 'DASHBOARD':
      return vendorPath('/dashboard')
    default:
      return vendorPath('/business-details')
  }
}
