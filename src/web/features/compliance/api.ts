import { queryOptions, useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/web/api/client'
import { everyItem } from '@/web/api/every-item'
import { toastOnFailure } from '@/web/api/query-client'
import { mutationKeys, queryKeys } from '@/web/api/query-keys'
import { toast } from '@/web/lib/toast'
import {
  endpoints,
  type AddNoteRequest,
  type ApproveRequest,
  type AuditAsked,
  type AuditEntry,
  type CaseFile,
  type FieldCheck,
  type OverrideRiskRequest,
  type QueuedRequest,
  type QueueItem,
  type RejectQueuedRequest,
  type RejectRequest,
  type ResolveHitRequest,
  type SendInfoRequest,
} from '@/contract'
import { inReview, REQUEST_KIND_LABEL } from '@/domain/banking/requests'
import { isUnassigned } from '@/domain/compliance/queue'
import { undoChecks, withChecks } from '@/domain/compliance/review'

export function queueQuery() {
  return queryOptions({
    queryKey: queryKeys.compliance.queue,
    queryFn: () => apiClient.get(endpoints.complianceQueue),
  })
}

/**
 * The queue's unassigned cases, once known; read, never watched, as the starting shell reads it too. The console's
 * shell watches the queue, so a claim brings the count down.
 */
export function useUnassigned() {
  return useQueryClient().getQueryData(queueQuery().queryKey)?.filter(isUnassigned).length
}

/** Every request for a sub-account or a virtual IBAN, decided ones too, newest first (canvas CmpRequests). */
export function requestsQuery() {
  return queryOptions({
    queryKey: queryKeys.compliance.requests,
    queryFn: () => apiClient.get(endpoints.complianceRequests),
  })
}

/** How many requests wait to be decided, once known; read, never watched, as `useUnassigned` is. */
export function useRequestsInReview() {
  return useQueryClient().getQueryData(requestsQuery().queryKey)?.filter(inReview).length
}

/** A page of the audit log, filtered and sorted by the server (canvas CmpAudit). */
export function auditQuery(asked: AuditAsked) {
  return queryOptions({
    queryKey: queryKeys.compliance.audit(asked),
    queryFn: () => apiClient.get(endpoints.complianceAudit, undefined, { ...asked }),
    // Every action anywhere adds to it, a client's included, so it's fetched afresh each time it opens.
    staleTime: 0,
  })
}

/** Everyone in the audit log, for its Who filter. */
export function auditPeopleQuery() {
  return queryOptions({
    queryKey: queryKeys.compliance.auditPeople,
    queryFn: () => apiClient.get(endpoints.complianceAuditPeople),
    staleTime: 0,
  })
}

/** Fetches every entry the filters leave, not only a page, then saves them. */
export function useExportAudit(save: (entries: AuditEntry[]) => void) {
  return useMutation({
    mutationFn: (asked: AuditAsked) =>
      everyItem((page) => apiClient.get(endpoints.complianceAudit, undefined, { ...asked, ...page })),
    meta: toastOnFailure('We couldn’t export the audit log. Try again.'),
    onSuccess: save,
  })
}

/** The compliance team, for “Assign to…”. */
export function reviewersQuery() {
  return queryOptions({
    queryKey: queryKeys.compliance.reviewers,
    queryFn: () => apiClient.get(endpoints.complianceReviewers),
  })
}

/**
 * A case changed hands, a request was decided, or a refusal says it already had: the queue, the requests, the overview
 * and the open case are fetched again.
 */
function useRefreshConsole() {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: queryKeys.compliance.all })
}

/** One case; the workspace's every part reads it, so a check's answer replaces it whole. */
export function caseQuery(id: string) {
  return queryOptions({
    queryKey: queryKeys.compliance.case(id),
    queryFn: () => apiClient.get(endpoints.complianceCase, undefined, { id }),
  })
}

/**
 * Verify or flag fields. A check shows at once, as the reviewer clicks through a section. A refused one is taken back
 * alone, so checks still saving keep showing; once the last has settled, the case is read again as the server has it.
 */
export function useCheckFields(id: string) {
  const queryClient = useQueryClient()
  const { queryKey } = caseQuery(id)
  const mutationKey = mutationKeys.caseChecks(id)

  return useMutation({
    mutationKey,
    mutationFn: (checks: FieldCheck[]) => apiClient.send(endpoints.checkFields, { checks }, { params: { id } }),
    meta: toastOnFailure('We couldn’t save that check. Try again.'),
    onMutate: async (checks) => {
      // A case still loading would land over the checks shown here.
      await queryClient.cancelQueries({ queryKey })
      const before = queryClient.getQueryData(queryKey)?.checks ?? []
      queryClient.setQueryData(queryKey, (file) => file && { ...file, checks: withChecks(file.checks, checks) })

      return { before }
    },
    onError: (_error, checks, context) =>
      queryClient.setQueryData(
        queryKey,
        (file) => file && { ...file, checks: undoChecks(file.checks, checks, context?.before ?? []) },
      ),
    onSettled: () => {
      // Each answer holds only the checks saved by then, so only the last one's is the whole story.
      if (queryClient.isMutating({ mutationKey }) === 1) void queryClient.invalidateQueries({ queryKey })
    },
  })
}

/** Whether any of the case's checks are still on their way to the server, though already shown. */
export const useChecksSaving = (id: string) => useIsMutating({ mutationKey: mutationKeys.caseChecks(id) }) > 0

/** Take the case: In review, yours. */
export function useClaim(item: QueueItem) {
  const refreshConsole = useRefreshConsole()

  return useMutation({
    mutationFn: () => apiClient.send(endpoints.claimApplication, undefined, { params: { id: item.id } }),
    meta: toastOnFailure(`We couldn’t claim ${item.entityName}. Try again.`),
    onSettled: refreshConsole,
  })
}

/** Give the case to a reviewer (leads only). */
export function useAssign(item: QueueItem) {
  const refreshConsole = useRefreshConsole()

  return useMutation({
    mutationFn: (reviewerId: string) =>
      apiClient.send(endpoints.assignApplication, { reviewerId }, { params: { id: item.id } }),
    meta: toastOnFailure(`We couldn’t assign ${item.entityName}. Try again.`),
    onSettled: refreshConsole,
  })
}

/** Whether a request's decision is on its way, from its row or its card, so nothing else can decide it meanwhile. */
export const useDeciding = (id: string) => useIsMutating({ mutationKey: mutationKeys.requestDecision(id) }) > 0

/** The server's answer is the request as decided: shown at once, so its buttons and card go before the list is fetched. */
function useRequestAnswer() {
  const queryClient = useQueryClient()

  return (decided: QueuedRequest) =>
    queryClient.setQueryData(requestsQuery().queryKey, (requests) =>
      requests?.map((request) => (request.id === decided.id ? decided : request)),
    )
}

/** Open what was asked for, at once. */
export function useApproveRequest({ id, kind, name }: QueuedRequest) {
  const showDecided = useRequestAnswer()
  const refreshConsole = useRefreshConsole()

  return useMutation({
    mutationKey: mutationKeys.requestDecision(id),
    mutationFn: () => apiClient.send(endpoints.approveRequest, undefined, { params: { id } }),
    meta: toastOnFailure(`We couldn’t approve ${name}. Try again.`),
    onSuccess: (decided) => {
      showDecided(decided)
      toast.success(`${REQUEST_KIND_LABEL[kind]} ${name} is now active`)
    },
    onSettled: refreshConsole,
  })
}

/** Turn a request down for good, with a reason for the client. */
export function useRejectRequest({ id, kind, name }: QueuedRequest) {
  const showDecided = useRequestAnswer()
  const refreshConsole = useRefreshConsole()

  return useMutation({
    mutationKey: mutationKeys.requestDecision(id),
    mutationFn: (rejection: RejectQueuedRequest) =>
      apiClient.send(endpoints.rejectRequest, rejection, { params: { id } }),
    meta: toastOnFailure(`We couldn’t reject ${name}. Try again.`),
    onSuccess: (decided) => {
      showDecided(decided)
      toast.success(`${REQUEST_KIND_LABEL[kind]} ${name} rejected`)
    },
    onSettled: refreshConsole,
  })
}

/** The server's answer is the case as it now stands; the queue's rating may have moved with it. */
function useCaseAnswer(id: string) {
  const queryClient = useQueryClient()

  return (file: CaseFile) => {
    queryClient.setQueryData(caseQuery(id).queryKey, file)
    void queryClient.invalidateQueries({ queryKey: queryKeys.compliance.queue })
  }
}

/** Close a screening hit as a false positive or a true match. */
export function useResolveHit(appId: string) {
  return useMutation({
    mutationFn: ({ hitId, resolution }: { hitId: string; resolution: ResolveHitRequest }) =>
      apiClient.send(endpoints.resolveHit, resolution, { params: { id: hitId } }),
    meta: toastOnFailure('We couldn’t resolve that hit. Try again.'),
    onSuccess: useCaseAnswer(appId),
  })
}

/** Set the case's rating in place of the automatic one (leads only). */
export function useOverrideRisk(appId: string) {
  return useMutation({
    mutationFn: (override: OverrideRiskRequest) =>
      apiClient.send(endpoints.overrideRisk, override, { params: { id: appId } }),
    meta: toastOnFailure('We couldn’t save the override. Try again.'),
    onSuccess: useCaseAnswer(appId),
  })
}

/** Send every flagged field to the client as one request: the case then waits on them. */
export function useRequestInfo(appId: string) {
  return useMutation({
    mutationFn: (request: SendInfoRequest) => apiClient.send(endpoints.requestInfo, request, { params: { id: appId } }),
    meta: toastOnFailure('We couldn’t send the request. Try again.'),
    onSuccess: useCaseAnswer(appId),
  })
}

export function useApprove(appId: string) {
  return useMutation({
    mutationFn: (approval: ApproveRequest) =>
      apiClient.send(endpoints.approveApplication, approval, { params: { id: appId } }),
    meta: toastOnFailure('We couldn’t approve the application. Try again.'),
    onSuccess: useCaseAnswer(appId),
  })
}

export function useAddNote(appId: string) {
  return useMutation({
    mutationFn: (note: AddNoteRequest) => apiClient.send(endpoints.addNote, note, { params: { id: appId } }),
    meta: toastOnFailure('We couldn’t add your note. Try again.'),
    onSuccess: useCaseAnswer(appId),
  })
}

export function useReject(appId: string) {
  return useMutation({
    mutationFn: (rejection: RejectRequest) =>
      apiClient.send(endpoints.rejectApplication, rejection, { params: { id: appId } }),
    meta: toastOnFailure('We couldn’t reject the application. Try again.'),
    onSuccess: useCaseAnswer(appId),
  })
}
