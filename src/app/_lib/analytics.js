'use client'

/**
 * Sends a GA4 event via window.gtag (with dataLayer fallback).
 * Uses beacon transport when supported so events before redirects are not lost.
 */
export function trackGAEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || !eventName) return

  const payload = {
    transport_type: 'beacon',
    ...params,
  }

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, payload)
  } else {
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push(['event', eventName, payload])
  }
}
