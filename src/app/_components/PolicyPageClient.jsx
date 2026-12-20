'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Footer from './Footer'
import { fetchCmsSection } from '../_lib/cmsApi'

export default function PolicyPageClient({ cmsKey, badgeLabel, fallbackData, footerLinks = [] }) {
  const [doc, setDoc] = useState(fallbackData)

  useEffect(() => {
    let active = true
    fetchCmsSection(cmsKey, null).then((data) => {
      if (!active || !data) return
      setDoc({
        title: data.title || fallbackData.title,
        lastUpdated: data.lastUpdated || fallbackData.lastUpdated,
        intro: data.intro || fallbackData.intro,
        sections:
          Array.isArray(data.sections) && data.sections.length > 0
            ? data.sections
            : fallbackData.sections,
      })
    })
    return () => {
      active = false
    }
  }, [cmsKey, fallbackData])

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex flex-col font-sans text-gray-800">
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-[920px] mx-auto px-6 py-12 sm:py-14 space-y-2.5">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4361EE] bg-blue-50 border border-blue-100 px-3.5 py-1 rounded-full">
            {badgeLabel}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight m-0">
            {doc.title}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 m-0">
            <strong>Last Updated:</strong> {doc.lastUpdated}
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[920px] w-full mx-auto px-6 py-10 sm:py-12">
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-6 sm:p-10 space-y-8 text-sm text-gray-600 leading-relaxed">
          {doc.intro && (
            <p className="text-sm sm:text-base text-gray-700 m-0">{doc.intro}</p>
          )}

          {(doc.sections || []).map((section, idx) => (
            <section key={idx} className="space-y-2.5">
              <h2 className="text-lg font-extrabold text-gray-900 m-0">{section.heading}</h2>
              <p className="m-0 whitespace-pre-line">{section.body}</p>
            </section>
          ))}

          {footerLinks.length > 0 && (
            <div className="pt-4 border-t border-gray-100 flex flex-wrap gap-4 text-xs font-bold">
              {footerLinks.map((lnk) => (
                <Link key={lnk.href} href={lnk.href} className="text-[#4361EE] hover:underline no-underline">
                  {lnk.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
