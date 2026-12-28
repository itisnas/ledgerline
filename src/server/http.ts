import { http, type HttpResponseResolver } from 'msw'
import type { z } from 'zod'
import {
  API_PREFIX,
  needsIdempotencyKey,
  type AnyEndpoint,
  type Endpoint,
  type EndpointWithBody,
  type PathParams,
} from '@/contract'
import { problem } from './responses'
import type { StoredResponse } from './store/db'
import { rememberAnswer, rememberedAnswer } from './store/idempotency'
import { currentUser } from './store/users'

/** A mock route on the app's own origin. */
export function api(path: string) {
  return API_PREFIX + path
}

const HANDLER_FOR = { GET: http.get, POST: http.post, PUT: http.put, PATCH: http.patch, DELETE: http.delete }

/** The path after the API prefix, e.g. "/me". */
export function apiPath(request: Request) {
  return new URL(request.url).pathname.slice(API_PREFIX.length)
}

/** Tells one request body from another. A hash, so a long form isn’t stored again beside its answer. */
async function hashOfBody(request: Request) {
  const hash = await crypto.subtle.digest('SHA-256', await request.clone().arrayBuffer())

  return btoa(String.fromCharCode(...new Uint8Array(hash)))
}

function replay({ status, body }: StoredResponse) {
  return Response.json(body, { status, headers: { 'Idempotent-Replayed': 'true' } })
}

/**
 * Wraps a POST handler. The request must carry an Idempotency-Key; when the same user sends the same request with a key
 * seen before, it gets the first response back, and the write does not run again.
 */
export function idempotent(handler: HttpResponseResolver): HttpResponseResolver {
  return async (info) => {
    const { request } = info
    const key = request.headers.get('Idempotency-Key')
    if (!key) return problem(400, 'Missing Idempotency-Key header')

    // An answer belongs to a user, so with nobody signed in there is none to find or keep.
    const user = currentUser()
    if (!user) return handler(info)

    const scopedKey = `${user.id} ${request.method} ${apiPath(request)} ${key}`
    const bodyHash = await hashOfBody(request)

    const seen = rememberedAnswer(scopedKey)
    if (seen && seen.bodyHash !== bodyHash)
      return problem(422, 'This Idempotency-Key was already used for another request')
    if (seen) return replay(seen)

    const res = await handler(info)
    // A refusal or a server error wrote nothing, so the same request can be sent again and decided afresh.
    if (res instanceof Response && res.ok) {
      const body: unknown = await res.clone().json()
      rememberAnswer(scopedKey, { bodyHash, status: res.status, body })
    }

    return res
  }
}

/** Every route is made here, so a new POST can't forget its Idempotency-Key (spec: realistic behaviour). */
function handle(endpoint: AnyEndpoint, resolver: HttpResponseResolver) {
  const resolve = needsIdempotencyKey(endpoint.method) ? idempotent(resolver) : resolver

  return HANDLER_FOR[endpoint.method](api(endpoint.path), resolve)
}

/** A mock handler's answer: the body its contract promises, or an error response. */
type Answer<Result> = Result | Response | Promise<Result | Response>

function reply<Result>(result: Result | Response) {
  return result instanceof Response ? result : Response.json(result)
}

/** The endpoint's query parameters from the request's URL, or undefined if one is missing. */
function queryOf(endpoint: Endpoint<unknown>, request: Request): PathParams | undefined {
  const search = new URL(request.url).searchParams
  const names = endpoint.query ?? []
  if (names.some((name) => !search.has(name))) return undefined

  return Object.fromEntries(names.map((name) => [name, search.get(name) ?? '']))
}

function oneString(name: string, value: string | readonly string[] | undefined) {
  if (typeof value !== 'string')
    throw new Error(`Path parameter :${name} should be one string, got ${JSON.stringify(value)}`)

  return value
}

/** MSW types a value as possibly an array or missing; the contract's paths give exactly one string each. */
function asStrings(params: Record<string, string | readonly string[] | undefined>): PathParams {
  return Object.fromEntries(Object.entries(params).map(([name, value]) => [name, oneString(name, value)]))
}

/**
 * A mock route for a contract endpoint that takes no request body. `resolve` gets the path's `:name`
 * values and the endpoint's query parameters; a request missing one gets a 400.
 */
export function route<Result>(endpoint: Endpoint<Result>, resolve: (params: PathParams) => Answer<Result>) {
  return handle(endpoint, async ({ request, params }) => {
    const query = queryOf(endpoint, request)
    if (!query)
      return problem(400, 'The request doesn’t match the API', {
        errors: { query: `Needs ${endpoint.query?.join(', ')}` },
      })

    return reply(await resolve({ ...asStrings(params), ...query }))
  })
}

/**
 * Every bad field and what's wrong with it, keyed by its path, e.g. "role.role"; "body" when the whole body is wrong.
 */
function fieldErrors(error: z.ZodError) {
  return Object.fromEntries(error.issues.map((issue) => [issue.path.join('.') || 'body', issue.message]))
}

/**
 * A mock route for a contract endpoint that takes a request body. The body is checked against the
 * contract first: one that isn't JSON, or breaks the contract, gets a 400 naming each bad field.
 * `resolve` also gets the path's `:name` values.
 */
export function routeWithBody<Result, Body>(
  endpoint: EndpointWithBody<Result, Body>,
  resolve: (body: Body, params: PathParams) => Answer<Result>,
) {
  return handle(endpoint, async ({ request, params }) => {
    const json: unknown = await request.json().catch(() => undefined)
    const body = endpoint.body.safeParse(json)
    if (!body.success) return problem(400, 'The request doesn’t match the API', { errors: fieldErrors(body.error) })

    return reply(await resolve(body.data, asStrings(params)))
  })
}
