import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/_console/compliance/audit')({
  staticData: { title: 'Audit log', slice: '3.9' },
  component: ComingSoon,
})
