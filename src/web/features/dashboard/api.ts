import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/web/api/client'
import { endpoints } from '@/contract'

const activityKeys = { all: ['activity'] }

export function activityQuery() {
  return queryOptions({
    queryKey: activityKeys.all,
    queryFn: ({ signal }) => apiClient.get(endpoints.activity, signal),
  })
}
