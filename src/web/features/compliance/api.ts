import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/web/api/client'
import { endpoints } from '@/contract'

const complianceKeys = { queue: ['compliance', 'queue'] }

export function queueQuery() {
  return queryOptions({
    queryKey: complianceKeys.queue,
    queryFn: ({ signal }) => apiClient.get(endpoints.complianceQueue, signal),
  })
}
