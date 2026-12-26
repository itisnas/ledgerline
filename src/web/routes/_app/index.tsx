import { createFileRoute, getRouteApi, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { activityQuery } from '@/web/features/dashboard/api'
import { EntityFilter } from '@/web/features/dashboard/filters'
import { FirstTimeDashboard } from '@/web/features/dashboard/first-time'
import { GlobalDashboard } from '@/web/features/dashboard/global-dashboard'
import { entitiesQuery } from '@/web/api/entities'
import { HOME, meQuery } from '@/web/api/session'

const routeApi = getRouteApi('/_app/')

/** A value the address can't hold, from an old link or a typo, is dropped rather than failing the page. */
const DashboardSearch = z.object({
  /** `new-user` shows the first-time variant, where sign-up lands (spec: global dashboard). */
  view: z.literal('new-user').optional().catch(undefined),
  filter: EntityFilter.optional().catch(undefined),
})

function Dashboard() {
  const { view, filter } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()

  if (view === 'new-user') return <FirstTimeDashboard />

  // Replaced, not added, so Back leaves the dashboard rather than undoing a filter; and the page stays where it is.
  const onFilter = (chosen?: EntityFilter) =>
    void navigate({ search: { filter: chosen }, replace: true, resetScroll: false })

  return <GlobalDashboard filter={filter} onFilter={onFilter} />
}

export const Route = createFileRoute('/_app/')({
  staticData: { title: 'Dashboard' },
  validateSearch: (search) => DashboardSearch.parse(search),
  // Staff have no entities: their home is the console (spec: flows).
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery())
    if (me.kind === 'compliance') throw redirect({ to: HOME.compliance })
  },
  loaderDeps: ({ search }) => ({ view: search.view }),
  // Start every panel's request now, not when its panel mounts; nothing waits on them (spec: loading).
  loader: ({ context, deps }) => {
    void context.queryClient.prefetchQuery(entitiesQuery())
    if (deps.view !== 'new-user') void context.queryClient.prefetchQuery(activityQuery())
  },
  component: Dashboard,
})
