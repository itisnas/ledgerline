import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'
import { sessionKeys } from './session'

/** Exponential backoff: 1s, 2s, 4s… capped at 10s. */
export const retryDelay = (attempt: number) => Math.min(1000 * 2 ** attempt, 10_000)

/** GETs retry 3 times, never on a 4xx. */
export const shouldRetry = (failureCount: number, error: unknown) =>
  failureCount < 3 && !(error instanceof ApiError && error.status >= 400 && error.status < 500)

/** 5xx and network failures look like an outage; 4xx are the caller's problem. */
const isOutage = (error: unknown) => !(error instanceof ApiError) || error.status >= 500

export function createQueryClient() {
  // Two failed requests in a row: check /health now rather than at the next 15s poll.
  let failures = 0
  const onError = (error: unknown) => {
    if (isOutage(error) && ++failures >= 2) void client.refetchQueries({ queryKey: sessionKeys.health })
  }
  const notHealth = (key: readonly unknown[]) => key[0] !== sessionKeys.health[0]

  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onSuccess: (_data, query) => {
        if (notHealth(query.queryKey)) failures = 0
      },
      onError: (error, query) => {
        if (notHealth(query.queryKey)) onError(error)
      },
    }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: { staleTime: 30_000, gcTime: 10 * 60_000, retry: shouldRetry, retryDelay },
      mutations: { retry: false },
    },
  })
  return client
}
