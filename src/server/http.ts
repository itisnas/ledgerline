import { http, type HttpResponseResolver } from 'msw'
import type { z } from 'zod'
import {
  PROBLEM_CODE,
  API_PREFIX,
  needsIdempotencyKey,
  successStatus,
  versionIn,
  type AnyEndpoint,
  type Endpoint,
  type EndpointWithBody,
  type EndpointWithQuery,
  type OwnCode,
  type PathParams,
} from '@/contract'
import type { SharedCode } from '@/contract/endpoint-errors'
import { problem, type ProblemResponse } from './responses'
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
 * The requests being answered now: each one's key, and the hash of its body.
 * ponytail: one page's memory, so a key sent from two tabs at once is missed; a real backend keeps these in its database.
 */
const running = new Map<string, string>()

/**
 * Wraps a POST handler. The request must carry an Idempotency-Key; when the same user sends the same request with a key
 * seen before, it gets the first response back, and the write does not run again. While the first is still running there
 * is no response to give, so it gets a 409.
 */
export function idempotent(handler: HttpResponseResolver): HttpResponseResolver {
  return async (info) => {
    const { request } = info
    const key = request.headers.get('Idempotency-Key')
    if (!key) return problem(PROBLEM_CODE.idempotency_key_missing)

    // An answer belongs to a user, so with nobody signed in there is none to find or keep.
    const user = currentUser()
    if (!user) return handler(info)

    const scopedKey = `${user.id} ${request.method} ${apiPath(request)} ${key}`
    const bodyHash = await hashOfBody(request)

    const seen = rememberedAnswer(scopedKey)
    const firstHash = seen?.bodyHash ?? running.get(scopedKey)
    if (firstHash && firstHash !== bodyHash) return problem(PROBLEM_CODE.idempotency_key_reused)
    if (seen) return replay(seen)
    if (firstHash) return problem(PROBLEM_CODE.idempotency_key_in_use)

    running.set(scopedKey, bodyHash)
    try {
      const res = await handler(info)
      // A refusal or a server error wrote nothing, so the same request can be sent again and decided afresh.
      if (res instanceof Response && res.ok) {
        const body: unknown = await res.clone().json()
        rememberAnswer(scopedKey, { bodyHash, status: res.status, body })
      }

      return res
    } finally {
      running.delete(scopedKey)
    }
  }
}

/** Wraps the handler of an endpoint whose answers have a version: the request must say which one it has seen. */
function versioned(handler: HttpResponseResolver): HttpResponseResolver {
  return (info) => (info.request.headers.has('If-Match') ? handler(info) : problem(PROBLEM_CODE.version_missing))
}

/**
 * Every route is made here, so a new POST can't forget its Idempotency-Key (spec: realistic behaviour), nor a versioned
 * one its If-Match.
 */
function handle(endpoint: AnyEndpoint, resolver: HttpResponseResolver) {
  const checked = endpoint.versioned ? versioned(resolver) : resolver
  const resolve = needsIdempotencyKey(endpoint.method) ? idempotent(checked) : checked

  return HANDLER_FOR[endpoint.method](api(endpoint.path), resolve)
}

/** An error a handler may answer: one its endpoint declares, or one that endpoints share. */
type Refusal<Declared extends OwnCode> = ProblemResponse<Declared | SharedCode>

/** The body the endpoint's contract promises, or an error it may answer. */
type Outcome<Result, Declared extends OwnCode> = Result | Refusal<Declared>

/**
 * A mock handler's answer, now or later. NoInfer: the endpoint says what it can be, so a handler that answers anything
 * else fails the typecheck. An endpoint that declares no errors gives nothing to infer, so each route below defaults
 * `Declared` to `never`: the handler may answer only the shared ones.
 */
type Answer<Result, Declared extends OwnCode> =
  NoInfer<Outcome<Result, Declared>> | Promise<NoInfer<Outcome<Result, Declared>>>

function reply<Result>(endpoint: AnyEndpoint, result: Result | Response) {
  return result instanceof Response ? result : Response.json(result, { status: successStatus(endpoint) })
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
 * Every bad field and what's wrong with it, keyed by its path, e.g. "role.role"; `whole` when all of it is wrong.
 */
function fieldErrors(error: z.ZodError, whole: 'body' | 'query') {
  return Object.fromEntries(error.issues.map((issue) => [issue.path.join('.') || whole, issue.message]))
}

/** A 400 naming each part of the request the contract doesn't allow. */
const badRequest = (error: z.ZodError, whole: 'body' | 'query') =>
  problem(PROBLEM_CODE.invalid_request, { errors: fieldErrors(error, whole) })

/** The version of the answers the request has seen. Only a versioned endpoint is sure to be sent one. */
const versionSeen = (request: Request) => versionIn(request.headers.get('If-Match'))

/**
 * A mock route for a contract endpoint that takes no request body. `resolve` gets the path's `:name` values, and the
 * version a versioned endpoint was sent.
 */
export function route<Result, Declared extends OwnCode = never>(
  endpoint: Endpoint<Result, undefined, Declared>,
  resolve: (params: PathParams, seen: number) => Answer<Result, Declared>,
) {
  return handle(endpoint, async ({ request, params }) =>
    reply(endpoint, await resolve(asStrings(params), versionSeen(request))),
  )
}

/** The query's values by name. One given twice is a list, which no parameter takes, so it is refused, not half read. */
function queryOf(request: Request) {
  const search = new URL(request.url).searchParams

  return Object.fromEntries(
    [...search.keys()].map((name) => {
      const values = search.getAll(name)

      return [name, values.length > 1 ? values : values[0]]
    }),
  )
}

/**
 * A mock route for a contract endpoint that takes a query. The query is checked against the contract first: one that
 * breaks it gets a 400 naming each bad parameter. `resolve` also gets the path's `:name` values.
 */
export function routeWithQuery<Result, Query, Declared extends OwnCode = never>(
  endpoint: EndpointWithQuery<Result, Query, Declared>,
  resolve: (query: Query, params: PathParams) => Answer<Result, Declared>,
) {
  return handle(endpoint, async ({ request, params }) => {
    const query = endpoint.query.safeParse(queryOf(request))
    if (!query.success) return badRequest(query.error, 'query')

    return reply(endpoint, await resolve(query.data, asStrings(params)))
  })
}

/**
 * A mock route for a contract endpoint that takes a request body. The body is checked against the
 * contract first: one that isn't JSON, or breaks the contract, gets a 400 naming each bad field.
 * `resolve` also gets the path's `:name` values, and the version a versioned endpoint was sent.
 */
export function routeWithBody<Result, Body, Declared extends OwnCode = never>(
  endpoint: EndpointWithBody<Result, Body, Declared>,
  resolve: (body: Body, params: PathParams, seen: number) => Answer<Result, Declared>,
) {
  return handle(endpoint, async ({ request, params }) => {
    const json: unknown = await request.json().catch(() => undefined)
    const body = endpoint.body.safeParse(json)
    if (!body.success) return badRequest(body.error, 'body')

    return reply(endpoint, await resolve(body.data, asStrings(params), versionSeen(request)))
  })
}
