import { createFileRoute } from '@tanstack/react-router'
import { SignInPage } from '@/web/features/auth/sign-in'

export const Route = createFileRoute('/sign-in')({
  staticData: { title: 'Sign in' },
  component: SignInPage,
})
