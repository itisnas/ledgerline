import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { ForgotPasswordPage } from '@/web/features/auth/forgot-password'

const routeApi = getRouteApi('/forgot-password')

type ForgotPasswordSearch = { email?: string }

function ForgotPassword() {
  return <ForgotPasswordPage email={routeApi.useSearch().email ?? ''} />
}

export const Route = createFileRoute('/forgot-password')({
  staticData: { title: 'Reset your password' },
  validateSearch: (search): ForgotPasswordSearch => (typeof search.email === 'string' ? { email: search.email } : {}),
  component: ForgotPassword,
})
