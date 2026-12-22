import { createFileRoute } from '@tanstack/react-router'
import { SignUpPage } from '@/web/pages/auth/sign-up'

export const Route = createFileRoute('/sign-up')({
  staticData: { title: 'Create your account' },
  component: SignUpPage,
})
