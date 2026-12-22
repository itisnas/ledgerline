import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/pages/placeholders'

export const Route = createFileRoute('/e/$entityId/payments/bulk')({
  staticData: { title: 'Bulk payment', slice: '7.1' },
  component: ComingSoon,
})
