import { onlineManager, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { healthQuery, isDataQuery } from '@/web/api/session'
import { SERVICES, type Health, type Service } from '@/contract'

export type ConnectionStatus = 'unknown' | 'ok' | 'degraded' | 'down'
export const HEALTH_POLL_MS = 15_000

/** What the banner and the sidebar dot show, from the browser's online state and the last health check. */
function connectionStatus(online: boolean, health: Health | undefined, healthFailed: boolean): ConnectionStatus {
  if (!online || healthFailed) return 'down'
  if (!health) return 'unknown'
  if (health.status === 'down') return 'down'
  if (health.status === 'degraded') return 'degraded'

  return 'ok'
}

/** In a partial outage, the one service that is down. */
function downServiceOf(health: Health | undefined): Service | undefined {
  if (!health) return undefined

  return SERVICES.find((service) => health.services[service] === 'down')
}

function useOnline() {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
  )
}

/** Backend health, polled every 15s, plus the browser's online state. */
export function useConnection() {
  const online = useOnline()
  const health = useQuery({ ...healthQuery(), refetchInterval: HEALTH_POLL_MS, retry: false, staleTime: 0 })
  const status = connectionStatus(online, health.data, health.isError)

  return {
    status,
    online,
    downService: status === 'degraded' ? downServiceOf(health.data) : undefined,
    lastCheckedAt: Math.max(health.dataUpdatedAt, health.errorUpdatedAt),
    isChecking: health.isFetching,
    recheck: health.refetch,
  }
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
