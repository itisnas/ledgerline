import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import type { DemoHealth, Health, Me } from './types'

export const sessionKeys = {
  me: ['me'],
  health: ['health'],
  demoHealth: ['__demo', 'health'],
}

export function meQuery() {
  return queryOptions({
    queryKey: sessionKeys.me,
    queryFn: ({ signal }) => apiClient.get<Me>('/me', signal),
  })
}

export function healthQuery() {
  return queryOptions({
    queryKey: sessionKeys.health,
    queryFn: ({ signal }) => apiClient.get<Health>('/health', signal),
  })
}

export function demoHealthQuery() {
  return queryOptions({
    queryKey: sessionKeys.demoHealth,
    queryFn: () => apiClient.get<DemoHealth>('/__demo/health'),
  })
}

/** Everything except the health check: the data the user is looking at. */
export function isDataQuery(query: { queryKey: readonly unknown[] }) {
  return query.queryKey[0] !== sessionKeys.health[0]
}
