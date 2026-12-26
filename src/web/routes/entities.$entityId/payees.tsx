import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/payees')({
  staticData: { title: 'Payees' },
  component: ComingSoon,
})
