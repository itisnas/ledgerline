import { createFileRoute } from '@tanstack/react-router'
import { AuthComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/verify-email')({
  staticData: { title: 'Verify your email', slice: '1.4' },
  component: AuthComingSoon,
})
