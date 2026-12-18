'use client'

import ApexGuardVideoPlayer from './ApexGuardVideoPlayer'

// Customer deck video path in /public
export const CUSTOMER_DECK_VIDEO_PATH = '/video_deck.mp4'

export default function CustomerDeckVideo() {
  return (
    <section
      id="customer-deck"
      className="py-16 sm:py-20 bg-white border-t border-gray-200/80 font-sans"
    >
      <div className="max-w-[1140px] mx-auto px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-zinc-800 bg-zinc-100 border border-zinc-200 px-3.5 py-1 rounded-full">
            Customer Deck
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight m-0">
            Watch the ApexGuard Customer Walkthrough
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 m-0 leading-relaxed">
            Explore how we match your smartphone model, deliver accessories, and provide bubble-free doorstep installation.
          </p>
        </div>

        <div className="max-w-[960px] mx-auto">
          <ApexGuardVideoPlayer
            src={CUSTOMER_DECK_VIDEO_PATH}
            poster="/hero-page.webp"
            title="ApexGuard Customer Walkthrough"
            storageKey="apexguard_customer_deck_time"
          />
        </div>
      </div>
    </section>
  )
}
