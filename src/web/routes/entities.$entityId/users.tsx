import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/users')({
  staticData: { title: 'User admin', slice: '8.1' },
  component: ComingSoon,
})
