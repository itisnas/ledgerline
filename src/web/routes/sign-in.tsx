import { createFileRoute } from '@tanstack/react-router'
import { SignInPage } from '@/web/pages/auth/sign-in'

export const Route = createFileRoute('/sign-in')({
  staticData: { title: 'Sign in' },
  component: SignInPage,
})
