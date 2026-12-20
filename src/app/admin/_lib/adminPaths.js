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
