import { queryOptions } from '@tanstack/react-query'
import { endpoints } from '@/contract'
import { apiClient } from './client'

export function applicationsQuery() {
  return queryOptions({
    queryKey: ['applications'],
    queryFn: ({ signal }) => apiClient.get(endpoints.applications, signal),
  })
}

export function applicationQuery(id: string) {
  return queryOptions({
    queryKey: ['applications', id],
    queryFn: ({ signal }) => apiClient.get(endpoints.application, signal, { id }),
  })
}
