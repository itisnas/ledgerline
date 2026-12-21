import { createFileRoute } from '@tanstack/react-router'
import { activityQuery } from '@/api/activity'
import { entitiesQuery } from '@/api/entities'
import { FirstTimeDashboard } from '@/pages/dashboard/first-time'
import { GlobalDashboard } from '@/pages/dashboard/global-dashboard'

/** `?view=new-user` shows the first-time variant, where sign-up lands (spec: global dashboard). */
type DashboardSearch = { view?: 'new-user' }

export const Route = createFileRoute('/_app/')({
  staticData: { title: 'Dashboard' },
  validateSearch: (search): DashboardSearch => (search.view === 'new-user' ? { view: 'new-user' } : {}),
  loaderDeps: ({ search }) => search,
  // Start every panel's request now, not when its panel mounts; nothing waits on them (spec: loading).
  loader: ({ context, deps }) => {
    void context.queryClient.prefetchQuery(entitiesQuery())
    if (deps.view !== 'new-user') void context.queryClient.prefetchQuery(activityQuery())
  },
  component: Dashboard,
})

function Dashboard() {
  return Route.useSearch().view === 'new-user' ? <FirstTimeDashboard /> : <GlobalDashboard />
}
