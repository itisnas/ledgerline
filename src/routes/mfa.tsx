import { createFileRoute } from '@tanstack/react-router'
import { AuthComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/mfa')({
  staticData: { title: 'Two-step verification', slice: '1.1' },
  component: AuthComingSoon,
})
