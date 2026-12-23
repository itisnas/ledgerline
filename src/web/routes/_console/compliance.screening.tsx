import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/_console/compliance/screening')({
  staticData: { title: 'Screening', slice: '3.5' },
  component: ComingSoon,
})
