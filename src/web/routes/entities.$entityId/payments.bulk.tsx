import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/payments/bulk')({
  staticData: { title: 'Bulk payment', slice: '7.1' },
  component: ComingSoon,
})
