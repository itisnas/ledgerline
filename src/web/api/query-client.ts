import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from '@/web/lib/toast'
import { ApiError, isStale } from './client'
import { isDataQuery } from './session'
import { queryKeys } from './query-keys'

/** Exponential backoff: 1s, 2s, 4s… capped at 10s. */
export function retryDelay(attempt: number) {
  return Math.min(1000 * 2 ** attempt, 10_000)
}

/** A 4xx: the server understood and said no, so the same request would get the same answer, unless `isStillRunning`. */
export function isClientError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status >= 400 && error.status < 500
}

/** GETs retry 3 times, never on a 4xx. */
export function shouldRetry(failureCount: number, error: unknown) {
  return failureCount < 3 && !isClientError(error)
}

/** 5xx and network failures look like an outage; 4xx are the caller's problem. */
function isOutage(error: unknown) {
  return !(error instanceof ApiError) || error.status >= 500
}

/**
 * Counts failed requests in a row. After two, it checks /health at once
 * instead of waiting for the next 15s poll, so the banner shows quickly.
 */
function outageWatcher(checkHealth: () => void) {
  let failures = 0

  return {
    succeeded() {
      failures = 0
    },
    failed(error: unknown) {
      if (!isOutage(error)) return

      failures += 1
      if (failures >= 2) checkHealth()
    },
  }
}

/**
 * What a mutation says if it fails, as its `meta`: `meta: toastOnFailure('We couldn’t…')`. Without it, the
 * mutation handles its own errors (e.g. a wrong code shown under its field). A function, so the key can't be mistyped.
 */
export function toastOnFailure(message: string) {
  return { failure: message }
}

function sayWhatFailed(error: unknown, meta: Record<string, unknown> | undefined) {
  const failure = meta?.failure
  if (typeof failure === 'string' && !isStale(error)) toast.error(failure)
}

export function createQueryClient() {
  // The watcher and the client need each other; the watcher calls the client only after it exists.
  // oxlint-disable-next-line no-use-before-define
  const watcher = outageWatcher(() => void client.refetchQueries({ queryKey: queryKeys.health }))

  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onSuccess: (_data, query) => {
        if (isDataQuery(query)) watcher.succeeded()
      },
      onError: (error, query) => {
        if (isDataQuery(query)) watcher.failed(error)
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        watcher.failed(error)
        sayWhatFailed(error, mutation.meta)
      },
    }),
    defaultOptions: {
      queries: { staleTime: 30_000, gcTime: 10 * 60_000, retry: shouldRetry, retryDelay },
      mutations: { retry: false },
    },
  })

  return client
}
