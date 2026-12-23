import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/web/api/client'
import { endpoints } from '@/contract'

export function queueQuery() {
  return queryOptions({
    queryKey: ['compliance', 'queue'],
    queryFn: ({ signal }) => apiClient.get(endpoints.complianceQueue, signal),
  })
}
