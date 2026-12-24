import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/accounts/')({
  staticData: { title: 'Accounts', slice: '4.3' },
  component: ComingSoon,
})
