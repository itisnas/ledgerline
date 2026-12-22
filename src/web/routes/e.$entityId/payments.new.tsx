import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/pages/placeholders'

export const Route = createFileRoute('/e/$entityId/payments/new')({
  staticData: { title: 'New payment', slice: '5.6' },
  component: ComingSoon,
})
