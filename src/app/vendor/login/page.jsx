import AuthPage from '../../_components/AuthPage'

export const metadata = {
  title: 'Vendor Sign In | ApexGuard',
  description: 'Sign in to your ApexGuard Vendor Portal account.',
}

export default function VendorLoginPage() {
  return <AuthPage initialMode="login" />
}
