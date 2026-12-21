import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'

/** Exponential backoff: 1s, 2s, 4s… capped at 10s. */
export const retryDelay = (attempt: number) => Math.min(1000 * 2 ** attempt, 10_000)

/** GETs retry 3 times, never on a 4xx. */
export const shouldRetry = (failureCount: number, error: unknown) =>
  failureCount < 3 && !(error instanceof ApiError && error.status >= 400 && error.status < 500)

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, gcTime: 10 * 60_000, retry: shouldRetry, retryDelay },
      mutations: { retry: false },
    },
  })
}
