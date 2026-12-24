import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/accounts/$accountId')({
  staticData: { title: 'Account', slice: '4.4' },
  component: ComingSoon,
})
