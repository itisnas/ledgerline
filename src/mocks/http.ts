import { delay, type HttpResponseResolver } from 'msw'
import { read, write } from './db'
import { currentHealth } from './health'
import { random } from './random'
import { problem } from './responses'

const API_PREFIX = `${import.meta.env.BASE_URL}api/v1`

/** A mock route under the app's base path, as a same-origin API would be. */
export function api(path: string) {
  return API_PREFIX + path
}

/** The path after /api/v1, e.g. "/me". */
export function apiPath(request: Request) {
  return new URL(request.url).pathname.slice(API_PREFIX.length)
}

/** Latency in ms. Critical data (session, summaries) is fast; the rest varies. */
const LATENCY = {
  critical: [80, 150],
  default: [150, 900],
}

/** Wait like a real backend: a range per kind of call, an occasional 2–3s tail, ×3 when degraded. */
export async function latency(kind: 'critical' | 'default' = 'default') {
  if (import.meta.env.MODE === 'test') return
  const [min, max] = LATENCY[kind]
  const hasTail = kind === 'default' && random() < 0.03
  const ms = hasTail ? 2000 + random() * 1000 : min + random() * (max - min)
  const slowdown = currentHealth().mode === 'degraded' ? 3 : 1
  await delay(ms * slowdown)
}

function replay(stored: { status: number; body: unknown }) {
  return new Response(JSON.stringify(stored.body), {
    status: stored.status,
    headers: { 'Content-Type': 'application/json', 'Idempotent-Replayed': 'true' },
  })
}

async function remember(key: string, res: Response) {
  const body: unknown = await res.clone().json()
  // ponytail: keys are kept forever; prune by age if the stored database grows past a few hundred KB.
  write((db) => {
    db.idempotency[key] = { status: res.status, body }
  })
}

/**
 * Wraps a POST handler. The request must carry an Idempotency-Key; a key seen before
 * gets the first response back, and the write does not run again.
 */
export function idempotent(handler: HttpResponseResolver): HttpResponseResolver {
  return async (info) => {
    const key = info.request.headers.get('Idempotency-Key')
    if (!key) return problem(400, 'Missing Idempotency-Key header')

    const seen = read().idempotency[key]
    if (seen) return replay(seen)

    const res = await handler(info)
    // Server errors are not remembered, so the client can retry them.
    if (res instanceof Response && res.status < 500) await remember(key, res)
    return res
  }
}
