import { queryOptions, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { authKeys } from './auth'
import { apiClient } from './client'
import { forgetFailedWrites } from './optimistic-collection'
import { endpoints, type DemoHealth, type DemoSettings, type Me, UserKind } from '@/contract'

/** Where each kind of user starts: compliance staff in the console, clients on the global dashboard (spec: flows). */
export const HOME: Record<UserKind, '/' | '/compliance'> = { client: '/', compliance: '/compliance' }

const SIDE_KEY = 'ledgerline-side'

/** Remembers which side was signed in, so the next cold load draws that shell before the session is known. */
export const rememberSide = (side: UserKind) => localStorage.setItem(SIDE_KEY, side)

/** The side last signed in here, if any: a guess to draw with, never what decides access. */
export const rememberedSide = () => UserKind.safeParse(localStorage.getItem(SIDE_KEY)).data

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

function isSignInStep(query: { queryKey: readonly unknown[] }) {
  return query.queryKey[0] === authKeys.all[0]
}

/**
 * A new user is signed in: forget the last user's data (entities, activity…) so it never shows while theirs
 * loads, then remember who is signed in. The sign-in steps' own queries stay, as their page is still showing.
 */
export function useStartSession() {
  const queryClient = useQueryClient()

  return (me: Me) => {
    forgetFailedWrites(queryClient)
    queryClient.removeQueries({ predicate: (query) => isDataQuery(query) && !isSignInStep(query) })
    queryClient.setQueryData(meQuery().queryKey, me)
  }
}

/** Signed out: forget everything the user was shown. */
export function useForgetSession() {
  const queryClient = useQueryClient()

  return () => {
    forgetFailedWrites(queryClient)
    queryClient.removeQueries({ predicate: isDataQuery })
  }
}

/** The demo was reset: drop every cached answer, so no page shows data from before it, and fetch again. */
export function useResetCache() {
  const queryClient = useQueryClient()

  return () => {
    forgetFailedWrites(queryClient)

    return queryClient.resetQueries()
  }
}

/** The data on screen may be out of date (the API is back): fetch it again in the background. */
export function useRefreshData() {
  const queryClient = useQueryClient()

  // One identity across renders, so an effect can depend on it.
  return useCallback(() => queryClient.invalidateQueries({ predicate: isDataQuery }), [queryClient])
}

/** Ask again now for the data on screen, without waiting for the next retry. */
export function useRetryData() {
  const queryClient = useQueryClient()

  return () => queryClient.refetchQueries({ type: 'active', predicate: isDataQuery })
}

/** When the newest data on screen arrived: the "Showing data from 14:32" time. 0 if none yet. */
export function useNewestDataAt() {
  const queryClient = useQueryClient()

  return () => {
    const times = queryClient
      .getQueryCache()
      .getAll()
      .filter(isDataQuery)
      .map((query) => query.state.dataUpdatedAt)

    return Math.max(0, ...times)
  }
}

/** Who is signed in, if already known; read, never watched. */
export function useCachedMe() {
  return useQueryClient().getQueryData(meQuery().queryKey)
}

/** The backend's new health modes: keep them, and check the health at once so the banner follows. */
export function useStoreDemoHealth() {
  const queryClient = useQueryClient()

  return (next: DemoHealth) => {
    queryClient.setQueryData(demoHealthQuery().queryKey, next)
    void queryClient.refetchQueries({ queryKey: sessionKeys.health })
  }
}

export function useStoreDemoSettings() {
  const queryClient = useQueryClient()

  return (next: DemoSettings) => queryClient.setQueryData(demoSettingsQuery().queryKey, next)
}
