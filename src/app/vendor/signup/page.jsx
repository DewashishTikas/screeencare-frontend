import AuthPage from '../../_components/AuthPage'

export const metadata = {
  title: 'Vendor Registration | ApexGuard',
  description: 'Create an ApexGuard Vendor Portal account.',
}

export default function VendorSignupPage() {
  return <AuthPage initialMode="signup" />
}
