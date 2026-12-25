import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/transactions')({
  staticData: { title: 'Transactions' },
  component: ComingSoon,
})
