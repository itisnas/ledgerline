import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/pages/placeholders'

export const Route = createFileRoute('/e/$entityId/users')({
  staticData: { title: 'User admin', slice: '8.1' },
  component: ComingSoon,
})
