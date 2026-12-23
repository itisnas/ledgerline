import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/web/api/client'
import { toastOnFailure } from '@/web/api/query-client'
import { endpoints, type FieldCheck, type QueueItem } from '@/contract'

const complianceKeys = {
  all: ['compliance'],
  queue: ['compliance', 'queue'],
  reviewers: ['compliance', 'reviewers'],
  case: (id: string) => ['compliance', 'case', id],
}

export function queueQuery() {
  return queryOptions({
    queryKey: complianceKeys.queue,
    queryFn: ({ signal }) => apiClient.get(endpoints.complianceQueue, signal),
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

/** Verify or flag fields; the workspace shows the case as the server now has it. */
export function useCheckFields(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (checks: FieldCheck[]) => apiClient.send(endpoints.checkFields, { checks }, { params: { id } }),
    meta: toastOnFailure('We couldn’t save that check. Try again.'),
    onSuccess: (file) => queryClient.setQueryData(caseQuery(id).queryKey, file),
  })
}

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
