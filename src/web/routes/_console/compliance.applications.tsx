import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/_console/compliance/applications')({
  staticData: { title: 'Applications', slice: '3.2' },
  component: ComingSoon,
})
