import { queryOptions, useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/web/api/client'
import { toastOnFailure } from '@/web/api/query-client'
import {
  endpoints,
  type AddNoteRequest,
  type ApproveRequest,
  type CaseFile,
  type FieldCheck,
  type OverrideRiskRequest,
  type QueueItem,
  type RejectRequest,
  type ResolveHitRequest,
  type SendInfoRequest,
} from '@/contract'
import { isUnassigned } from '@/domain/compliance/queue'
import { undoChecks, withChecks } from '@/domain/compliance/review'

const complianceKeys = {
  all: ['compliance'],
  queue: ['compliance', 'queue'],
  reviewers: ['compliance', 'reviewers'],
  audit: ['compliance', 'audit'],
  case: (id: string) => ['compliance', 'case', id],
  checks: (id: string) => ['compliance', 'case', id, 'checks'],
}

export function queueQuery() {
  return queryOptions({
    queryKey: complianceKeys.queue,
    queryFn: ({ signal }) => apiClient.get(endpoints.complianceQueue, signal),
  })
}

/**
 * The queue's unassigned cases, once known; read, never watched, as the starting shell reads it too. The console's
 * shell watches the queue, so a claim brings the count down.
 */
export function useUnassigned() {
  return useQueryClient().getQueryData(queueQuery().queryKey)?.filter(isUnassigned).length
}

/** Every action in the console, newest first (canvas CmpAudit). */
export function auditQuery() {
  return queryOptions({
    queryKey: complianceKeys.audit,
    queryFn: ({ signal }) => apiClient.get(endpoints.complianceAudit, signal),
    // Every action anywhere adds to it, a client's included, so it's fetched afresh each time it opens.
    staleTime: 0,
  })
}

/** The compliance team, for “Assign to…”. */
export function reviewersQuery() {
  return queryOptions({
    queryKey: complianceKeys.reviewers,
    queryFn: ({ signal }) => apiClient.get(endpoints.complianceReviewers, signal),
  })
}

/**
 * A case changed hands, or a refusal says it already had: the queue, its tabs, the overview and the open case are
 * fetched again.
 */
function useRefreshQueue() {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: complianceKeys.all })
}

/** One case; the workspace's every part reads it, so a check's answer replaces it whole. */
export function caseQuery(id: string) {
  return queryOptions({
    queryKey: complianceKeys.case(id),
    queryFn: ({ signal }) => apiClient.get(endpoints.complianceCase, signal, { id }),
  })
}

/**
 * Verify or flag fields. A check shows at once, as the reviewer clicks through a section. A refused one is taken back
 * alone, so checks still saving keep showing; once the last has settled, the case is read again as the server has it.
 */
export function useCheckFields(id: string) {
  const queryClient = useQueryClient()
  const { queryKey } = caseQuery(id)
  const mutationKey = complianceKeys.checks(id)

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
export const useChecksSaving = (id: string) => useIsMutating({ mutationKey: complianceKeys.checks(id) }) > 0

/** Take the case: In review, yours. */
export function useClaim(item: QueueItem) {
  const refreshQueue = useRefreshQueue()

  return useMutation({
    mutationFn: () => apiClient.send(endpoints.claimApplication, undefined, { params: { id: item.id } }),
    meta: toastOnFailure(`We couldn’t claim ${item.entityName}. Try again.`),
    onSettled: refreshQueue,
  })
}

/** Give the case to a reviewer (leads only). */
export function useAssign(item: QueueItem) {
  const refreshQueue = useRefreshQueue()

  return useMutation({
    mutationFn: (reviewer: string) =>
      apiClient.send(endpoints.assignApplication, { reviewer }, { params: { id: item.id } }),
    meta: toastOnFailure(`We couldn’t assign ${item.entityName}. Try again.`),
    onSettled: refreshQueue,
  })
}

/** The server's answer is the case as it now stands; the queue's rating may have moved with it. */
function useCaseAnswer(id: string) {
  const queryClient = useQueryClient()

  return (file: CaseFile) => {
    queryClient.setQueryData(caseQuery(id).queryKey, file)
    void queryClient.invalidateQueries({ queryKey: complianceKeys.queue })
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
