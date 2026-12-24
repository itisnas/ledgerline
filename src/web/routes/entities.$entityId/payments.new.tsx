import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/payments/new')({
  staticData: { title: 'New payment', slice: '5.6' },
  component: ComingSoon,
})
