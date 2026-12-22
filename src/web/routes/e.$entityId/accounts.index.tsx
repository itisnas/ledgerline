import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/pages/placeholders'

export const Route = createFileRoute('/e/$entityId/accounts/')({
  staticData: { title: 'Accounts', slice: '4.3' },
  component: ComingSoon,
})
