import { createFileRoute, getRouteApi, redirect } from '@tanstack/react-router'
import { activityQuery } from '@/web/features/dashboard/api'
import { FirstTimeDashboard } from '@/web/features/dashboard/first-time'
import { GlobalDashboard } from '@/web/features/dashboard/global-dashboard'
import { entitiesQuery } from '@/web/api/entities'
import { HOME, meQuery } from '@/web/api/session'

const routeApi = getRouteApi('/_app/')

/** `?view=new-user` shows the first-time variant, where sign-up lands (spec: global dashboard). */
type DashboardSearch = { view?: 'new-user' }

function Dashboard() {
  return routeApi.useSearch().view === 'new-user' ? <FirstTimeDashboard /> : <GlobalDashboard />
}

export const Route = createFileRoute('/_app/')({
  staticData: { title: 'Dashboard' },
  validateSearch: (search): DashboardSearch => (search.view === 'new-user' ? { view: 'new-user' } : {}),
  // Staff have no entities: their home is the console (spec: flows).
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery())
    if (me.kind === 'compliance') throw redirect({ to: HOME.compliance })
  },
  loaderDeps: ({ search }) => search,
  // Start every panel's request now, not when its panel mounts; nothing waits on them (spec: loading).
  loader: ({ context, deps }) => {
    void context.queryClient.prefetchQuery(entitiesQuery())
    if (deps.view !== 'new-user') void context.queryClient.prefetchQuery(activityQuery())
  },
  component: Dashboard,
})
