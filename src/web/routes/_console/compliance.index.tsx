import { createFileRoute } from '@tanstack/react-router'
import { OverviewPage } from '@/web/features/compliance/overview/overview-page'

export const Route = createFileRoute('/_console/compliance/')({
  staticData: { title: 'Overview' },
  component: OverviewPage,
})
