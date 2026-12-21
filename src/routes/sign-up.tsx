import { createFileRoute } from '@tanstack/react-router'
import { AuthComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/sign-up')({
  staticData: { title: 'Create your account', slice: '1.4' },
  component: AuthComingSoon,
})
