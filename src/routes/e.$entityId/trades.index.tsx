import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/e/$entityId/trades/')({
  staticData: { title: 'Trades', slice: '7.3' },
  component: ComingSoon,
})
