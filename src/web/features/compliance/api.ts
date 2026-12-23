import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/web/api/client'
import { toastOnFailure } from '@/web/api/query-client'
import { endpoints, type FieldCheck, type QueueItem } from '@/contract'
import { undoChecks, withChecks } from '@/domain/compliance/review'

const complianceKeys = {
  all: ['compliance'],
  queue: ['compliance', 'queue'],
  reviewers: ['compliance', 'reviewers'],
  case: (id: string) => ['compliance', 'case', id],
  checks: (id: string) => ['compliance', 'case', id, 'checks'],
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
