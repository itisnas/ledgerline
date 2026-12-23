import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/_console/compliance/')({
  staticData: { title: 'Overview', slice: '3.2' },
  component: ComingSoon,
})
