import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/approvals')({
  staticData: { title: 'Approvals', slice: '6.2' },
  component: ComingSoon,
})
