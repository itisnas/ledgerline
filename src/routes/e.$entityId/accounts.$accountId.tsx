import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/e/$entityId/accounts/$accountId')({
  staticData: { title: 'Account', slice: '4.4' },
  component: ComingSoon,
})
