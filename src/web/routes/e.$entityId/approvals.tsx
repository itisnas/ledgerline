import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/pages/placeholders'

export const Route = createFileRoute('/e/$entityId/approvals')({
  staticData: { title: 'Approvals', slice: '6.2' },
  component: ComingSoon,
})
