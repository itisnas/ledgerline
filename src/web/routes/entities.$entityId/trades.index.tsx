import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/trades/')({
  staticData: { title: 'Trades', slice: '7.3' },
  component: ComingSoon,
})
