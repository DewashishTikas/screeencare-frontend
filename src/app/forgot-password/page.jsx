import AuthPage from '../_components/AuthPage'

export const metadata = {
  title: 'Forgot Password | Apexguard',
  description: 'Verify your email with OTP and create a new password.',
}

export default function ForgotPasswordPage() {
  return <AuthPage initialMode="forgot" />
}
