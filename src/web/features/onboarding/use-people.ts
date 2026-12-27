import { useIsMutating, useMutation } from '@tanstack/react-query'
import { endpoints, type Application, type ApplicationPerson } from '@/contract'
import { apiClient } from '@/web/api/client'
import { mutationKeys } from '@/web/api/query-keys'
import { toast } from '@/web/lib/toast'
import { useStoreSavedApplication } from './api'
import type { SectionSave } from './sections/use-section-save'

/** A change to the application's people, sent now. Each use is its own, so only its button shows it working. */
export function usePeopleChange<Input>(appId: string, send: (input: Input) => Promise<Application>) {
  const storeSaved = useStoreSavedApplication()

  return useMutation({
    mutationKey: mutationKeys.peopleChanges(appId),
    mutationFn: send,
    onSuccess: storeSaved,
  })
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
  const saving = useIsMutating({ mutationKey: mutationKeys.peopleChanges(application.id) }) > 0

  return { saved: application, unsaved: 0, saving, failed: false, flush: () => Promise.resolve(application) }
}
