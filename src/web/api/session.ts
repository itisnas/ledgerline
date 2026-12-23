import { queryOptions, type QueryClient } from '@tanstack/react-query'
import { AUTH_KEY } from './auth'
import { apiClient } from './client'
import { endpoints, type Me, type UserKind } from '@/contract'

/** Where each kind of user starts: compliance staff in the console, clients on the global dashboard (spec: flows). */
export const HOME: Record<UserKind, '/' | '/compliance'> = { client: '/', compliance: '/compliance' }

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

/**
 * A new user is signed in: forget the last user's data (entities, activity…) so it never shows while theirs
 * loads, then remember who is signed in. The sign-in steps' own queries stay, as their page is still showing.
 */
export function startSession(queryClient: QueryClient, me: Me) {
  queryClient.removeQueries({ predicate: (query) => isDataQuery(query) && query.queryKey[0] !== AUTH_KEY })
  queryClient.setQueryData(sessionKeys.me, me)
}
