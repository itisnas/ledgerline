import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/trades/new')({
  staticData: { title: 'New trade', slice: '7.4' },
  component: ComingSoon,
})
