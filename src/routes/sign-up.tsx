import { createFileRoute } from '@tanstack/react-router'
import { SignUpPage } from '@/pages/auth/sign-up'

export const Route = createFileRoute('/sign-up')({
  staticData: { title: 'Create your account' },
  component: SignUpPage,
})
