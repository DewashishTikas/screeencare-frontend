import PolicyPageClient from '../_components/PolicyPageClient'

export const metadata = {
  title: 'Terms & Conditions | ApexGuard',
  description:
    'Terms & Conditions governing the use of ApexGuard website, products, orders, business accounts, and doorstep installation services.',
}

const FALLBACK_DATA = {
  title: 'Terms & Conditions',
  lastUpdated: 'December 13, 2026',
  intro:
    'Welcome to ApexGuard. By accessing or using our website and services, you agree to the following Terms & Conditions. Please read them carefully before placing an order.',
  sections: [
    {
      heading: '1. About ApexGuard',
      body: 'ApexGuard is a smartphone accessories and protection platform offering products such as tempered glass, flip covers, and decorative accessories. We aim to make smartphone protection convenient and accessible.',
    },
    {
      heading: '2. User Accounts',
      body: 'Users must provide accurate and complete information when creating an account. You are responsible for maintaining the confidentiality of your login credentials and notifying us of unauthorized access.',
    },
    {
      heading: '3. Products & Availability',
      body: 'All products are listed subject to availability. Customers must select the correct smartphone brand and model before purchasing.',
    },
    {
      heading: '4. Orders & Payments',
      body: 'Orders are subject to successful confirmation and product availability. Payments must be completed using the payment methods available at checkout.',
    },
    {
      heading: '5. Shipping & Delivery',
      body: 'Delivery is available in supported PIN code locations. Delivery timelines are estimates and may vary depending on location and operational conditions.',
    },
    {
      heading: '6. Returns & Refunds',
      body: 'Return and replacement requests are governed by our Return & Refund Policy. Refunds, where approved, are processed according to the applicable payment provider timelines.',
    },
    {
      heading: '7. Governing Law & Contact',
      body: 'These Terms & Conditions are governed by the laws of India. For questions, contact us via our Contact Us page.',
    },
  ],
}

export default function TermsPage() {
  return (
    <PolicyPageClient
      cmsKey="terms"
      badgeLabel="Legal"
      fallbackData={FALLBACK_DATA}
      footerLinks={[
        { label: 'Privacy Policy →', href: '/privacy' },
        { label: 'Return & Refund Policy →', href: '/refund-policy' },
        { label: 'Shipping & Delivery Policy →', href: '/shipping-policy' },
      ]}
    />
  )
}
