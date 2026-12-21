import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import type { ActivityEvent } from './types'

export function activityQuery() {
  return queryOptions({
    queryKey: ['activity'],
    queryFn: ({ signal }) => apiClient.get<ActivityEvent[]>('/activity', signal),
  })
}
