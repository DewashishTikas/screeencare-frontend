'use client'

import { useEffect, useState } from 'react'
import ApexGuardVideoPlayer from './ApexGuardVideoPlayer'
import { fetchCmsSection } from '../_lib/cmsApi'

// Customer deck video path in /public
export const CUSTOMER_DECK_VIDEO_PATH = '/video_deck.mp4'

const DEFAULT_VIDEO_CMS = {
  videoTitle: 'Watch the ApexGuard Customer Walkthrough',
  videoSubtitle:
    'Explore how we match your smartphone model, deliver accessories, and provide bubble-free doorstep installation.',
  videoSrc: CUSTOMER_DECK_VIDEO_PATH,
  videoPoster: '/hero-page.webp',
}

export default function CustomerDeckVideo() {
  const [cms, setCms] = useState(DEFAULT_VIDEO_CMS)

  useEffect(() => {
    let active = true
    fetchCmsSection('home', DEFAULT_VIDEO_CMS).then((data) => {
      if (active && data) {
        setCms({
          videoTitle: data.videoTitle || DEFAULT_VIDEO_CMS.videoTitle,
          videoSubtitle: data.videoSubtitle || DEFAULT_VIDEO_CMS.videoSubtitle,
          videoSrc: data.videoSrc || DEFAULT_VIDEO_CMS.videoSrc,
          videoPoster: data.videoPoster || DEFAULT_VIDEO_CMS.videoPoster,
        })
      }
    })
    return () => {
      active = false
    }
  }, [])

  return (
    <section
      id="customer-deck"
      className="py-16 sm:py-20 bg-white border-t border-gray-200/80 font-sans"
    >
      <div className="max-w-[1140px] mx-auto px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight m-0">
            {cms.videoTitle}
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 m-0 leading-relaxed">
            {cms.videoSubtitle}
          </p>
        </div>

        <div className="max-w-[960px] mx-auto">
          <ApexGuardVideoPlayer
            src={cms.videoSrc}
            poster={cms.videoPoster}
            title={cms.videoTitle}
            storageKey="apexguard_customer_deck_time"
          />
        </div>
      </div>
    </section>
  )
}
