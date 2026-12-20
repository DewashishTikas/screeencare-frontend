'use client'

import { useSyncExternalStore } from 'react'

const emptySubscribe = () => () => {}

export function isAdminSubdomainHost() {
  if (typeof window === 'undefined') return false
  return window.location.hostname.toLowerCase().startsWith('admin.')
}

export function useIsAdminSubdomain() {
  return useSyncExternalStore(
    emptySubscribe,
    () => isAdminSubdomainHost(),
    () => false
  )
}

export function adminHref(subPath = '/', isSubdomain = false) {
  const normalized = subPath.startsWith('/') ? subPath : `/${subPath}`
  if (isSubdomain) {
    return normalized
  }
  return normalized === '/' ? '/admin' : `/admin${normalized}`
}

export function getAdminPortalUrl(subPath = '/') {
  const normalized = subPath.startsWith('/') ? subPath : `/${subPath}`
  if (typeof window === 'undefined') return normalized

  const envAdminUrl = process.env.NEXT_PUBLIC_ADMIN_URL
  if (envAdminUrl && !window.location.hostname.includes('localhost')) {
    return `${envAdminUrl.replace(/\/$/, '')}${normalized}`
  }

  const { protocol, hostname, port } = window.location
  const portPart = port ? `:${port}` : ''
  const lowerHost = hostname.toLowerCase()

  if (lowerHost.startsWith('admin.')) {
    return normalized
  }
  if (lowerHost === 'apexguard.cv' || lowerHost.endsWith('.apexguard.cv')) {
    return `${protocol}//admin.apexguard.cv${portPart}${normalized}`
  }
  return normalized === '/' ? '/admin' : `/admin${normalized}`
}
