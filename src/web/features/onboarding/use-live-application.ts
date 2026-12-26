import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import type { Application } from '@/contract'
import { applicationQuery, applicationsQuery } from './api'

/** How often the page asks again while a link is out, so a check that finishes shows within a few seconds. */
const CHECK_POLL_MS = 3000

/** Whether a check is out: someone's link, or your own identity check. */
function awaitingCheck(application: Application | undefined) {
  if (!application) return false

  const linkOut = application.people.some((person) => !person.isYou && person.idCheck === 'Link sent')

  return linkOut || application.identity.check === 'Submitted'
}

/** The application, asked for again every few seconds while a check is out. */
export function useLiveApplication(application: Application) {
  const { data } = useQuery({
    ...applicationQuery(application.id),
    initialData: application,
    refetchInterval: (query) => (awaitingCheck(query.state.data) ? CHECK_POLL_MS : false),
  })

  return data
}

/** The user's applications, asked for again every few seconds while a check is out on any of them. */
export function useLiveApplications() {
  const { data } = useSuspenseQuery({
    ...applicationsQuery(),
    refetchInterval: (query) => (query.state.data?.some(awaitingCheck) ? CHECK_POLL_MS : false),
  })

  return data
}
