import PolicyPageClient from '../_components/PolicyPageClient'

export const metadata = {
  title: 'Shipping & Delivery Policy | ApexGuard',
  description:
    'How ApexGuard processes, ships, and delivers smartphone accessories and doorstep installation orders.',
}

const FALLBACK_DATA = {
  title: 'Shipping & Delivery Policy',
  lastUpdated: 'December 13, 2026',
  intro:
    'At ApexGuard, we aim to deliver your smartphone accessories safely and conveniently. This policy explains how orders are processed, shipped, and delivered.',
  sections: [
    {
      heading: '1. Delivery Availability & Processing',
      body: 'Delivery is available in supported PIN code locations. Orders are processed after successful confirmation and payment, with timelines varying by product availability and order volume.',
    },
    {
      heading: '2. Delivery Time & Shipping Charges',
      body: 'Estimated delivery times and applicable shipping charges are displayed during checkout before order confirmation.',
    },
    {
      heading: '3. Order Tracking & Responsibilities',
      body: 'Track your order status anytime in your ApexGuard account. Please provide accurate delivery addresses and contact details so our delivery partners or technicians can reach you.',
    },
    {
      heading: '4. Business Orders & Installation Services',
      body: 'Bulk orders may have dedicated processing timelines. Professional installation availability depends on PIN code coverage and technician availability.',
    },
  ],
}

export default function ShippingPolicyPage() {
  return (
    <PolicyPageClient
      cmsKey="shipping-policy"
      badgeLabel="Policies"
      fallbackData={FALLBACK_DATA}
      footerLinks={[
        { label: 'Return & Refund Policy →', href: '/refund-policy' },
        { label: 'Track Order →', href: '/track' },
      ]}
    />
  )
}
