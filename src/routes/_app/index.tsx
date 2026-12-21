import { createFileRoute } from '@tanstack/react-router'
import { activityQuery } from '@/api/activity'
import { entitiesQuery } from '@/api/entities'
import { GlobalDashboard } from '@/pages/dashboard/global-dashboard'

export const Route = createFileRoute('/_app/')({
  staticData: { title: 'Dashboard' },
  // Start every panel's request now, not when its panel mounts; nothing waits on them (spec: loading).
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(entitiesQuery())
    void context.queryClient.prefetchQuery(activityQuery())
  },
  component: GlobalDashboard,
})
