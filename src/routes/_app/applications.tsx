import { createFileRoute } from '@tanstack/react-router'
import { applicationsQuery } from '@/api/applications'
import { ApplicationsPage } from '@/pages/applications/applications-page'

export const Route = createFileRoute('/_app/applications')({
  staticData: { title: 'Applications' },
  // Critical data: the list decides the page's whole layout, so it's awaited and the page draws once, complete.
  loader: ({ context }) => context.queryClient.ensureQueryData(applicationsQuery()),
  component: ApplicationsPage,
})
