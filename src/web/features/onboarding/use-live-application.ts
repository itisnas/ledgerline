import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { IDENTITY_CHECK, ID_CHECK_STATUS, type Application, type ApplicationSummary } from '@/contract'
import { applicationQuery, applicationsQuery } from './api'

/** How often the page asks again while a link is out, so a check that finishes shows within a few seconds. */
const CHECK_POLL_MS = 3000

/** Whether a check is out: someone's link, or your own identity check. */
function awaitingCheck({ people, identityCheck }: Pick<ApplicationSummary, 'people' | 'identityCheck'>) {
  const linkOut = people.some((person) => !person.isYou && person.idCheck === ID_CHECK_STATUS.link_sent)

  return linkOut || identityCheck === IDENTITY_CHECK.submitted
}

const checkOut = ({ people, identity }: Application) => awaitingCheck({ people, identityCheck: identity.check })

/** The application, asked for again every few seconds while a check is out. */
export function useLiveApplication(application: Application) {
  const { data } = useQuery({
    ...applicationQuery(application.id),
    initialData: application,
    refetchInterval: (query) => (query.state.data && checkOut(query.state.data) ? CHECK_POLL_MS : false),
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
