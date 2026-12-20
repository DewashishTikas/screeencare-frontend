
'use client'

import { motion } from 'motion/react'
import Link from 'next/link'

export default function Footer() {
  return (
    <motion.footer
      className="bg-gray-100 border-t border-gray-200 py-10 px-6 max-sm:py-8 max-sm:px-4"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
    >
      <div className="max-w-[1200px] mx-auto flex items-center justify-between max-md:flex-col max-md:gap-6 max-md:text-center">
        <div className="flex flex-col gap-1">
          <strong className="text-base font-bold text-gray-900">Apexguard</strong>
          <span className="text-[13px] text-gray-400">Doorstep screen-protector installation.</span>
        </div>
        <nav className="flex flex-wrap justify-center gap-5 max-md:gap-4">
          <Link href="/about" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            About us
          </Link>
          <Link href="/blog" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Blog
          </Link>
          <Link href="/careers" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Careers
          </Link>
          <Link href="/partners" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Partners
          </Link>
          <Link href="/pricing" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Vendor Pricing
          </Link>
          <Link href="/testimonials" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Testimonials
          </Link>
          <Link href="/contact" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Contact
          </Link>
          <Link href="/apply-technician" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Become a Technician
          </Link>
          <Link href="/faqs" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            FAQs
          </Link>
          <Link href="/privacy" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Terms &amp; Conditions
          </Link>
          <Link href="/refund-policy" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Return &amp; Refund
          </Link>
          <Link href="/shipping-policy" className="text-[13px] text-gray-500 no-underline hover:text-gray-900 transition-colors">
            Shipping &amp; Delivery
          </Link>
        </nav>
      </div>
    </motion.footer>
  )
}
