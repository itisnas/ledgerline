import { delay, HttpResponse, type HttpResponseResolver } from 'msw'
import type { Problem } from '@/api/types'
import { read, write } from './db'

/** Mock routes live under the app's base path, like a same-origin API would. */
export const api = (path: string) => `${import.meta.env.BASE_URL}api/v1${path}`

/** Latency per kind of endpoint, in ms. */
const LATENCY = {
  critical: [80, 150],
  default: [150, 900],
  accounts: [200, 400],
  payments: [300, 700],
  trades: [500, 900],
} as const
export type LatencyKind = keyof typeof LATENCY

let latencyOn = import.meta.env.MODE !== 'test'
export function setLatency(on: boolean) {
  latencyOn = on
}

/** Every random choice in the mock goes through here, so tests can pin it. */
export let random = Math.random
export function setRandom(fn: () => number) {
  random = fn
}

let slowdown = () => 1
/** Degraded mode triples latency; set from health.ts to avoid an import cycle. */
export function setSlowdown(fn: () => number) {
  slowdown = fn
}

/** Wait like a real backend: a range per endpoint, plus an occasional 2–3s tail on non-critical calls. */
export async function latency(kind: LatencyKind = 'default') {
  if (!latencyOn) return
  const [min, max] = LATENCY[kind]
  const tail = kind !== 'critical' && random() < 0.03
  await delay((tail ? 2000 + random() * 1000 : min + random() * (max - min)) * slowdown())
}

export function problem(status: number, title: string, extra: Omit<Problem, 'status' | 'title'> = {}, headers?: HeadersInit) {
  return HttpResponse.json({ title, status, ...extra } satisfies Problem, {
    status,
    headers: { 'Content-Type': 'application/problem+json', ...headers },
  })
}

/**
 * Wraps a POST resolver: requires an Idempotency-Key, and replays the first response for a repeated key
 * instead of running the write again.
 */
export function idempotent(resolver: HttpResponseResolver): HttpResponseResolver {
  return async (info) => {
    const key = info.request.headers.get('Idempotency-Key')
    if (!key) return problem(400, 'Missing Idempotency-Key header')
    const seen = read().idempotency[key]
    if (seen) return HttpResponse.json(seen.body as never, { status: seen.status, headers: { 'Idempotent-Replayed': 'true' } })
    const res = await resolver(info)
    if (res instanceof Response && res.status < 500) {
      const body = res.status === 204 ? null : await res.clone().json()
      // ponytail: keys are kept forever; prune by age if the stored DB grows past a few hundred KB.
      write((db) => {
        db.idempotency[key] = { status: res.status, body }
      })
    }
    return res
  }
}
