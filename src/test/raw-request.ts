import { api } from '@/server/http'

/** A request as any caller could send it, outside the contract: a bad body, or a path with no endpoint yet. */
export function sendRaw(method: string, path: string, body?: unknown) {
  return fetch(new URL(api(path), location.origin), {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

/** The HTTP status a GET to `path` answers with. */
export const statusOf = async (path: string) => (await sendRaw('GET', path)).status
