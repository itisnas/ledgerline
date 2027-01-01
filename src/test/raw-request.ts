import { needsIdempotencyKey, type Method } from '@/contract'
import { api } from '@/server/http'

/**
 * A request as any caller could send it, outside the contract: a bad body, or a path with no endpoint yet. A POST
 * carries an Idempotency-Key, as every caller's must; `ifMatch` is the version it says it has seen.
 */
export function sendRaw(method: Method, path: string, body?: unknown, ifMatch?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (ifMatch) headers['If-Match'] = ifMatch
  if (needsIdempotencyKey(method)) headers['Idempotency-Key'] = crypto.randomUUID()

  return fetch(new URL(api(path), location.origin), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

/** The HTTP status a GET to `path` answers with. */
export const statusOf = async (path: string) => (await sendRaw('GET', path)).status
