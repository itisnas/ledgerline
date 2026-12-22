import { createFileRoute } from '@tanstack/react-router'
import { applicationsQuery } from '@/web/features/onboarding/api'
import { ApplicationsLoading } from '@/web/features/onboarding/list/applications-loading'
import { ApplicationsPage } from '@/web/features/onboarding/list/applications-page'

export const Route = createFileRoute('/_app/applications')({
  staticData: { title: 'Applications' },
  // Critical data: the list decides the page's whole layout, so it's awaited and the page draws once, complete.
  loader: ({ context }) => context.queryClient.ensureQueryData(applicationsQuery()),
  // Until then its title and New entity draw, and the cards as skeletons.
  pendingComponent: ApplicationsLoading,
  component: ApplicationsPage,
})
