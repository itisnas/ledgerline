import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/_console/compliance/requests')({
  staticData: { title: 'Sub-account requests', slice: '4.9' },
  component: ComingSoon,
})
