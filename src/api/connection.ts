import { onlineManager, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { healthQuery, sessionKeys } from './session'
import type { Service } from './types'

export type ConnectionStatus = 'unknown' | 'ok' | 'degraded' | 'down'
export const HEALTH_POLL_MS = 15_000

const subscribeOnline = (cb: () => void) => onlineManager.subscribe(cb)

/** Backend health, from /health polled every 15s, and the browser's online state. */
export function useConnection() {
  const online = useSyncExternalStore(subscribeOnline, () => onlineManager.isOnline())
  const health = useQuery({ ...healthQuery(), refetchInterval: HEALTH_POLL_MS, retry: false, staleTime: 0 })

  let status: ConnectionStatus
  if (!online || health.isError || health.data?.status === 'down') status = 'down'
  else if (!health.data) status = 'unknown'
  else status = health.data.status === 'degraded' ? 'degraded' : 'ok'

  const downService = health.data
    ? (Object.entries(health.data.services).find(([, s]) => s === 'down')?.[0] as Service | undefined)
    : undefined

  return {
    status,
    online,
    /** In a partial outage, the one service that is down. */
    downService: status === 'degraded' ? downService : undefined,
    lastCheckedAt: Math.max(health.dataUpdatedAt, health.errorUpdatedAt),
    isChecking: health.isFetching,
    recheck: health.refetch,
  }
}

/** When the newest data on screen arrived: the "Showing data from 14:32" time. */
export function useNewestDataAt() {
  const qc = useQueryClient()
  return () =>
    Math.max(0, ...qc.getQueryCache().getAll().filter((q) => q.queryKey[0] !== sessionKeys.health[0]).map((q) => q.state.dataUpdatedAt))
}
