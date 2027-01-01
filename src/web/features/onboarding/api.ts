import { keepPreviousData, queryOptions, useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useRouter } from '@tanstack/react-router'
import {
  COMPANY_SEARCH_MIN,
  endpoints,
  type Application,
  type ApplicationPerson,
  type BusinessProfileAnswers,
  type CompanyDetailsAnswers,
  type DeclarationsAnswers,
  type DocumentsAnswers,
  type EntityTypeAnswers,
  type IdentityAnswers,
  type PersonDetails,
} from '@/contract'
import { apiClient } from '@/web/api/client'
import { isClientError, toastOnFailure } from '@/web/api/query-client'
import { mutationKeys, queryKeys } from '@/web/api/query-keys'
import { toast } from '@/web/lib/toast'
import { required } from './required'

export function applicationsQuery() {
  return queryOptions({
    queryKey: queryKeys.applications.all,
    queryFn: () => apiClient.get(endpoints.applications),
  })
}

export function applicationQuery(id: string) {
  return queryOptions({
    queryKey: queryKeys.applications.one(id),
    queryFn: () => apiClient.get(endpoints.application, undefined, { id }),
  })
}

/** Companies House matches for what's typed. Shorter than the minimum, it doesn't ask. */
export function companySearchQuery(typed: string) {
  const q = typed.trim()

  return queryOptions({
    queryKey: queryKeys.companiesHouse(q),
    queryFn: ({ signal }) => apiClient.get(endpoints.searchCompaniesHouse, signal, { q }),
    enabled: q.length >= COMPANY_SEARCH_MIN,
    // The last results stay up while the next ones load, so the list doesn't flicker as you type.
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })
}

/**
 * What every write below ends with, as each answers with the whole application: it is kept as the server has it, and the
 * lists that show it (Applications, entities) are fetched again.
 */
function useStoreSavedApplication() {
  const queryClient = useQueryClient()

  return (application: Application) => {
    queryClient.setQueryData(applicationQuery(application.id).queryKey, application)
    void queryClient.invalidateQueries({ queryKey: queryKeys.applications.all, exact: true })
    void queryClient.invalidateQueries({ queryKey: queryKeys.entities.all })
  }
}

/** Starts a Draft for a new entity and opens its overview. `onStarted` runs first, e.g. to close a popover. */
export function useStartApplication(onStarted?: () => void) {
  const storeSaved = useStoreSavedApplication()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: () => apiClient.send(endpoints.startApplication, undefined),
    meta: toastOnFailure('We couldn’t start a new entity. Try again.'),
    onSuccess: (started) => {
      storeSaved(started)
      onStarted?.()

      return navigate({ to: '/onboarding/$appId', params: { appId: started.id } })
    },
  })
}

/** Saves a Draft's new name. The breadcrumb and the tab take theirs from the page's loader, so it runs again. */
export function useRename(appId: string) {
  const storeSaved = useStoreSavedApplication()
  const router = useRouter()
  const mutationKey = mutationKeys.rename(appId)

  return useMutation({
    mutationKey,
    // One at a time, so the last name typed is the one that stays.
    scope: { id: mutationKey.join() },
    mutationFn: (entityName: string) =>
      apiClient.send(endpoints.updateApplication, { entityName }, { params: { id: appId } }),
    meta: toastOnFailure('We couldn’t save the new name. Try again.'),
    onSuccess: (application) => {
      storeSaved(application)
      void router.invalidate()
    },
  })
}

/** Whether a new name is still on its way to the server. */
export const useRenaming = (appId: string) => useIsMutating({ mutationKey: mutationKeys.rename(appId) }) > 0

/**
 * Fetches the application again, for a page whose answers were changed somewhere else. A mutation, so the page knows
 * while it loads, and a failure says so.
 */
export function useLoadLatest(appId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => queryClient.fetchQuery({ ...applicationQuery(appId), staleTime: 0 }),
    meta: toastOnFailure('We couldn’t load the latest answers. Try again.'),
  })
}

/** Answers to save, and the version of the section they change. */
type VersionedAnswers<Answers> = { answers: Answers; version: number }

/** Sends one section's answers. Each section names its own in its rules, and `useSendSection` calls it. */
export type SendSection<Answers> = (appId: string, save: VersionedAnswers<Answers>) => Promise<Application>

export const sendEntityType: SendSection<EntityTypeAnswers> = (id, { answers, version }) =>
  apiClient.send(endpoints.saveEntityType, answers, { params: { id }, version })

export const sendCompanyDetails: SendSection<CompanyDetailsAnswers> = (id, { answers, version }) =>
  apiClient.send(endpoints.saveCompanyDetails, answers, { params: { id }, version })

export const sendBusinessProfile: SendSection<BusinessProfileAnswers> = (id, { answers, version }) =>
  apiClient.send(endpoints.saveBusinessProfile, answers, { params: { id }, version })

export const sendIdentity: SendSection<IdentityAnswers> = (id, { answers, version }) =>
  apiClient.send(endpoints.saveIdentity, answers, { params: { id }, version })

export const sendDocuments: SendSection<DocumentsAnswers> = (id, { answers, version }) =>
  apiClient.send(endpoints.saveDocuments, answers, { params: { id }, version })

export const sendDeclarations: SendSection<DeclarationsAnswers> = (id, { answers, version }) =>
  apiClient.send(endpoints.saveDeclarations, answers, { params: { id }, version })

/** Saves a section's answers. No toast: the save bar says when it fails. `onSaved` runs first, with the answer. */
export function useSendSection<Answers>(
  appId: string,
  send: SendSection<Answers>,
  onSaved: (application: Application) => void,
) {
  const storeSaved = useStoreSavedApplication()

  return useMutation({
    mutationFn: (save: VersionedAnswers<Answers>) => send(appId, save),
    onSuccess: (application) => {
      onSaved(application)
      storeSaved(application)
    },
  })
}

/** Refetches the application once a change to its people is refused: they were changed, or taken off, somewhere else. */
function useRefetchOnRefusal(appId: string) {
  const queryClient = useQueryClient()

  return (error: unknown) => {
    if (isClientError(error)) void queryClient.invalidateQueries({ queryKey: queryKeys.applications.one(appId) })
  }
}

/** Adds someone to the application or, given a `person`, changes their details: the drawer is both. */
export function useSavePerson(appId: string, person: ApplicationPerson | undefined) {
  return useMutation({
    mutationKey: mutationKeys.peopleChanges(appId),
    mutationFn: (details: PersonDetails) =>
      person
        ? apiClient.send(endpoints.updatePerson, details, {
            params: { id: appId, personId: person.id },
            version: person.version,
          })
        : apiClient.send(endpoints.addPerson, details, { params: { id: appId } }),
    meta: toastOnFailure('We couldn’t save their details. Try again.'),
    onSuccess: useStoreSavedApplication(),
    onError: useRefetchOnRefusal(appId),
  })
}

/** Takes someone off the application. */
export function useRemovePerson(appId: string, { id: personId, version }: ApplicationPerson) {
  return useMutation({
    mutationKey: mutationKeys.peopleChanges(appId),
    mutationFn: () => apiClient.send(endpoints.removePerson, undefined, { params: { id: appId, personId }, version }),
    onSuccess: useStoreSavedApplication(),
    onError: useRefetchOnRefusal(appId),
  })
}

/** Send a person their ID check link, or send it again; a toast says where it went, or that it didn't. */
export function useSendIdCheck(appId: string, personId: string) {
  const { mutate, isPending } = useMutation({
    mutationKey: mutationKeys.peopleChanges(appId),
    mutationFn: () => apiClient.send(endpoints.sendIdCheck, undefined, { params: { id: appId, personId } }),
    onSuccess: useStoreSavedApplication(),
  })

  const sendLink = () =>
    mutate(undefined, {
      onSuccess: ({ people }) => {
        const person = required(
          people.find(({ id }) => id === personId),
          'person whose link was sent',
        )
        toast.success(`ID check link sent to ${person.email}`)
      },
      onError: () => toast.error('We couldn’t send the link. Try again.'),
    })

  return { sendLink, sending: isPending }
}

/** Whether a change to the application's people is still on its way to the server. */
export const usePeopleSaving = (appId: string) => useIsMutating({ mutationKey: mutationKeys.peopleChanges(appId) }) > 0

/** Submits your identity check, once `save` has saved what's on screen. */
export function useSubmitIdentity(appId: string, save: () => Promise<unknown>) {
  return useMutation({
    mutationFn: async () => {
      await save()

      return apiClient.send(endpoints.submitIdentity, undefined, { params: { id: appId } })
    },
    meta: toastOnFailure('We couldn’t submit your identity check. Try again.'),
    onSuccess: useStoreSavedApplication(),
  })
}

/** Sending it to compliance the first time, or again once compliance's requests are answered. */
export type Sending = 'submit' | 'resubmit'

const SEND_TO_COMPLIANCE = {
  submit: { endpoint: endpoints.submitApplication, failure: 'We couldn’t submit your application. Try again.' },
  resubmit: { endpoint: endpoints.resubmitApplication, failure: 'We couldn’t resubmit your application. Try again.' },
}

/** Sends the application to compliance, then opens its overview. */
export function useSendApplication(appId: string, sending: Sending) {
  const storeSaved = useStoreSavedApplication()
  const navigate = useNavigate()
  const { endpoint, failure } = SEND_TO_COMPLIANCE[sending]

  return useMutation({
    mutationFn: () => apiClient.send(endpoint, undefined, { params: { id: appId } }),
    meta: toastOnFailure(failure),
    onSuccess: (sent) => {
      storeSaved(sent)
      void navigate({ to: '/onboarding/$appId', params: { appId: sent.id } })
    },
  })
}
