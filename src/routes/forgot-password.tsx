import { createFileRoute } from '@tanstack/react-router'
import { AuthComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/forgot-password')({
  staticData: { title: 'Reset your password', slice: '1.5' },
  component: AuthComingSoon,
})
