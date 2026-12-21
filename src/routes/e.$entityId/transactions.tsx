import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/e/$entityId/transactions')({
  staticData: { title: 'Transactions', slice: '4.7' },
  component: ComingSoon,
})
