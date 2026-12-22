import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/pages/placeholders'

export const Route = createFileRoute('/e/$entityId/bills')({
  staticData: { title: 'Bills', slice: '8.3' },
  component: ComingSoon,
})
