import { useIsMutating, useMutation, useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { toast } from '@/web/lib/toast'
import { endpoints, type Application, type ApplicationPerson } from '@/contract'
import { apiClient } from '@/web/api/client'
import { applicationQuery, applicationsQuery, useStoreSavedApplication } from '../api'
import type { SectionSave } from './use-section-save'

/** How often the page asks again while a link is out, so a check that finishes shows within a few seconds. */
const CHECK_POLL_MS = 3000

const peopleChanges = (appId: string) => ['people', appId]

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

/** A change to the application's people, sent now. Each use is its own, so only its button shows it working. */
export function usePeopleChange<Input>(appId: string, send: (input: Input) => Promise<Application>) {
  const storeSaved = useStoreSavedApplication()

  return useMutation({ mutationKey: peopleChanges(appId), mutationFn: send, onSuccess: storeSaved })
}

/** Send a person their ID check link, or send it again; a toast says where it went, or that it didn't. */
export function useSendIdCheck(appId: string, person: ApplicationPerson) {
  const { mutate, isPending } = usePeopleChange(appId, () =>
    apiClient.send(endpoints.sendIdCheck, undefined, { params: { id: appId, personId: person.id } }),
  )

  const sendLink = () =>
    mutate(undefined, {
      onSuccess: () => toast.success(`ID check link sent to ${person.email}`),
      onError: () => toast.error('We couldn’t send the link. Try again.'),
    })

  return { sendLink, sending: isPending }
}

/**
 * The footer's save state. Each change to the people is saved as it is made, so nothing is ever
 * left unsaved; "Saving…" shows while one is on its way.
 */
export function usePeopleSave(application: Application): SectionSave {
  const saving = useIsMutating({ mutationKey: peopleChanges(application.id) }) > 0

  return { saved: application, unsaved: 0, saving, failed: false, flush: () => Promise.resolve(application) }
}
