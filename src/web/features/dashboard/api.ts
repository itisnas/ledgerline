import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/web/api/client'
import { endpoints } from '@/contract'

export function activityQuery() {
  return queryOptions({
    queryKey: ['activity'],
    queryFn: ({ signal }) => apiClient.get(endpoints.activity, signal),
  })
}
