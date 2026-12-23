import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/web/api/client'
import { toastOnFailure } from '@/web/api/query-client'
import { endpoints, type QueueItem } from '@/contract'

const complianceKeys = { queue: ['compliance', 'queue'], reviewers: ['compliance', 'reviewers'] }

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
 * A case changed hands, or a refusal says it already had: the queue, its tabs and the overview are fetched again.
 */
function useRefreshQueue() {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: complianceKeys.queue })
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
