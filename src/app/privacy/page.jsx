import PolicyPageClient from '../_components/PolicyPageClient'

export const metadata = {
  title: 'Privacy Policy | ApexGuard',
  description:
    'Privacy Policy explaining how ApexGuard collects, uses, stores, and protects your personal information.',
}

const FALLBACK_DATA = {
  title: 'Privacy Policy',
  lastUpdated: 'December 13, 2026',
  intro:
    'At ApexGuard, your privacy matters to us. This Privacy Policy explains how we collect, use, store, and protect your personal information when you visit our website or use our services.',
  sections: [
    {
      heading: '1. Information We Collect',
      body: 'We collect personal details (name, email, phone), delivery information (shipping address, PIN code), account credentials, order history, and business details when you register as a business customer.',
    },
    {
      heading: '2. How We Use Your Information',
      body: 'We use your information to process and deliver orders, coordinate doorstep technician visits, manage customer and business accounts, provide support, and improve our platform.',
    },
    {
      heading: '3. Information Sharing',
      body: 'ApexGuard does not sell your personal information. We share relevant details only with trusted delivery partners, payment providers, hosting providers, and assigned technicians to fulfil your order.',
    },
    {
      heading: '4. Data Security & Retention',
      body: 'We take reasonable technical and organizational measures to protect your personal information and retain it only as long as necessary to provide services and comply with legal obligations.',
    },
    {
      heading: '5. Cookies & Your Rights',
      body: 'Our website uses cookies for session security and functionality. You may request access, correction, or deletion of your personal data by contacting our support team.',
    },
  ],
}

export default function PrivacyPage() {
  return (
    <PolicyPageClient
      cmsKey="privacy"
      badgeLabel="Legal"
      fallbackData={FALLBACK_DATA}
      footerLinks={[
        { label: 'Terms & Conditions →', href: '/terms' },
        { label: 'Contact Us →', href: '/contact' },
      ]}
    />
  )
}
