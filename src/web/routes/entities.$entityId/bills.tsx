import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/bills')({
  staticData: { title: 'Bills', slice: '8.3' },
  component: ComingSoon,
})
