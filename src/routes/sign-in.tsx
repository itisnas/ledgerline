import { createFileRoute } from '@tanstack/react-router'
import { AuthComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/sign-in')({
  staticData: { title: 'Sign in', slice: '1.1' },
  component: AuthComingSoon,
})
