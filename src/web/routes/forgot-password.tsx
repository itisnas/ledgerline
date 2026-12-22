import { createFileRoute } from '@tanstack/react-router'
import { ForgotPasswordPage } from '@/web/features/auth/forgot-password'

type ForgotPasswordSearch = { email?: string }

export const Route = createFileRoute('/forgot-password')({
  staticData: { title: 'Reset your password' },
  validateSearch: (search): ForgotPasswordSearch => (typeof search.email === 'string' ? { email: search.email } : {}),
  component: ForgotPassword,
})

function ForgotPassword() {
  return <ForgotPasswordPage email={Route.useSearch().email ?? ''} />
}
