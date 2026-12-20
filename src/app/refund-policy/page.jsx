import PolicyPageClient from '../_components/PolicyPageClient'

export const metadata = {
  title: 'Return & Refund Policy | ApexGuard',
  description:
    'Return, replacement, and refund conditions for ApexGuard smartphone accessories and bulk orders.',
}

const FALLBACK_DATA = {
  title: 'Return & Refund Policy',
  lastUpdated: 'December 13, 2026',
  intro:
    'At ApexGuard, customer satisfaction is important to us. We aim to provide quality smartphone accessories and reliable services. This policy explains the conditions for returns, replacements, and refunds.',
  sections: [
    {
      heading: '1. Return Eligibility',
      body: 'Customers may request a return or replacement if the product received is damaged, the wrong product or smartphone model was delivered, or the product has a manufacturing defect.',
    },
    {
      heading: '2. Non-Returnable Situations',
      body: 'Returns may not be accepted for damage caused by improper handling, normal wear and tear, incorrect model selection by the customer, or damage occurring after installation.',
    },
    {
      heading: '3. Reporting & Replacement Process',
      body: 'Contact our support team promptly with your order ID, description of the issue, and supporting photos or videos. Approved replacements are arranged subject to stock availability.',
    },
    {
      heading: '4. Refund Policy & Bulk Orders',
      body: 'Approved refunds are processed through the original payment method based on payment provider timelines. Business and bulk order returns are reviewed based on order details and product condition.',
    },
  ],
}

export default function RefundPolicyPage() {
  return (
    <PolicyPageClient
      cmsKey="refund-policy"
      badgeLabel="Policies"
      fallbackData={FALLBACK_DATA}
      footerLinks={[
        { label: 'Shipping & Delivery Policy →', href: '/shipping-policy' },
        { label: 'Contact Us →', href: '/contact' },
      ]}
    />
  )
}
