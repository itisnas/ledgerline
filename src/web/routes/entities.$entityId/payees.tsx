import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/payees')({
  staticData: { title: 'Payees', slice: '5.4' },
  component: ComingSoon,
})
