'use client'

import { sendGAEvent } from '@next/third-parties/google'

/**
 * Send a custom Google Analytics 4 event safely when GA is enabled.
 */
export function trackGAEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || !process.env.NEXT_PUBLIC_GA_ID) return
  try {
    sendGAEvent('event', eventName, params)
  } catch {}
}
