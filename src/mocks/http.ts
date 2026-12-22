import { delay, http, type HttpResponseResolver } from 'msw'
import type { z } from 'zod'
import type { PathParams } from '@/api/client'
import { API_PREFIX, type Endpoint, type EndpointWithBody } from '@/api/contract'
import { read, write } from './db'
import { currentHealth } from './health'
import { random } from './random'
import { problem } from './responses'

const BASE = `${import.meta.env.BASE_URL}${API_PREFIX}`

/** A mock route under the app's base path, as a same-origin API would be. */
export function api(path: string) {
  return BASE + path
}

const HANDLER_FOR = { GET: http.get, POST: http.post, PUT: http.put, DELETE: http.delete }

/** A mock handler's answer: the body its contract promises, or an error response. */
type Answer<Result> = Result | Response | Promise<Result | Response>

function reply<Result>(result: Result | Response) {
  return result instanceof Response ? result : Response.json(result)
}

/**
 * A mock route for a contract endpoint that takes no request body. `resolve` gets the path's `:name`
 * values and the endpoint's query parameters; a request missing one gets a 400.
 */
export function route<Result>(endpoint: Endpoint<Result>, resolve: (params: PathParams) => Answer<Result>) {
  return HANDLER_FOR[endpoint.method](api(endpoint.path), async ({ request, params }) => {
    const query = queryOf(endpoint, request)
    if (!query) return problem(400, 'The request doesn’t match the API', { errors: { query: `Needs ${endpoint.query?.join(', ')}` } })
    return reply(await resolve({ ...asStrings(params), ...query }))
  })
}

/** The endpoint's query parameters from the request's URL, or undefined if one is missing. */
function queryOf(endpoint: Endpoint<unknown>, request: Request): PathParams | undefined {
  const search = new URL(request.url).searchParams
  const names = endpoint.query ?? []
  if (names.some((name) => !search.has(name))) return undefined
  return Object.fromEntries(names.map((name) => [name, search.get(name) ?? '']))
}

/** MSW types a value as possibly an array or missing; the contract's paths give exactly one string each. */
function asStrings(params: Record<string, string | readonly string[] | undefined>): PathParams {
  return Object.fromEntries(Object.entries(params).map(([name, value]) => [name, oneString(name, value)]))
}

function oneString(name: string, value: string | readonly string[] | undefined) {
  if (typeof value !== 'string') throw new Error(`Path parameter :${name} should be one string, got ${JSON.stringify(value)}`)
  return value
}

/** Every bad field and what's wrong with it, keyed by its path, e.g. "role.role"; "body" when the whole body is wrong. */
function fieldErrors(error: z.ZodError) {
  return Object.fromEntries(error.issues.map((issue) => [issue.path.join('.') || 'body', issue.message]))
}

/**
 * A mock route for a contract endpoint that takes a request body. The body is checked against the
 * contract first: one that isn't JSON, or breaks the contract, gets a 400 naming each bad field.
 * `resolve` also gets the path's `:name` values.
 */
export function routeWithBody<Result, Body>(endpoint: EndpointWithBody<Result, Body>, resolve: (body: Body, params: PathParams) => Answer<Result>) {
  return HANDLER_FOR[endpoint.method](api(endpoint.path), async ({ request, params }) => {
    const json: unknown = await request.json().catch(() => undefined)
    const body = endpoint.body.safeParse(json)
    if (!body.success) return problem(400, 'The request doesn’t match the API', { errors: fieldErrors(body.error) })
    return reply(await resolve(body.data, asStrings(params)))
  })
}

/** The path after the API prefix, e.g. "/me". */
export function apiPath(request: Request) {
  return new URL(request.url).pathname.slice(BASE.length)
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
