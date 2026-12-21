import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import { endpoints } from './contract'

export const sessionKeys = {
  me: ['me'],
  health: ['health'],
  demoHealth: ['__demo', 'health'],
  demoSettings: ['__demo', 'settings'],
}

export function meQuery() {
  return queryOptions({
    queryKey: sessionKeys.me,
    queryFn: ({ signal }) => apiClient.get(endpoints.me, signal),
  })
}

export function healthQuery() {
  return queryOptions({
    queryKey: sessionKeys.health,
    queryFn: ({ signal }) => apiClient.get(endpoints.health, signal),
  })
}

export function demoHealthQuery() {
  return queryOptions({
    queryKey: sessionKeys.demoHealth,
    queryFn: () => apiClient.get(endpoints.demoHealth),
  })
}

export function demoSettingsQuery() {
  return queryOptions({
    queryKey: sessionKeys.demoSettings,
    queryFn: () => apiClient.get(endpoints.demoSettings),
  })
}

/** Everything except the health check: the data the user is looking at. */
export function isDataQuery(query: { queryKey: readonly unknown[] }) {
  return query.queryKey[0] !== sessionKeys.health[0]
}
