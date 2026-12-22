import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/e/$entityId/payments/')({
  staticData: { title: 'Payments', slice: '5.1' },
  component: ComingSoon,
})
