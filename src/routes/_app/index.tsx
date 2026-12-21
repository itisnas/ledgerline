import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/components/page-header'
import { EntitiesPanel } from '@/pages/dashboard/entities-panel'

export const Route = createFileRoute('/_app/')({
  staticData: { title: 'Dashboard' },
  component: GlobalDashboard,
})

function GlobalDashboard() {
  return (
    <>
      <PageHeader title="Dashboard" />
      <EntitiesPanel />
    </>
  )
}
