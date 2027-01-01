import {
  API_PREFIX,
  etagOf,
  needsIdempotencyKey,
  PATH_PARAM,
  Problem,
  PROBLEM_CODE,
  type AnyEndpoint,
  type Endpoint,
} from '@/contract'

export class ApiError extends Error {
  readonly status: number
  readonly problem?: Problem
  /** Seconds, from Retry-After on 429 and 503. */
  readonly retryAfter?: number

  constructor(status: number, problem?: Problem, retryAfter?: number) {
    super(problem?.title ?? `Request failed with ${status}`)
    this.status = status
    this.problem = problem
    this.retryAfter = retryAfter
  }
}

/** A 401: nobody is signed in, or the step this answers (a sign-in, a sign-up) has gone. */
export function isUnauthorized(error: unknown) {
  return error instanceof ApiError && error.status === 401
}

/** A 412: what this would save has changed since it was loaded. The page offers the latest, so no toast says it failed. */
export function isStale(error: unknown) {
  return error instanceof ApiError && error.status === 412
}

/** The first send of this request is still running, so nobody knows yet whether it will succeed. */
export function isStillRunning(error: unknown) {
  return error instanceof ApiError && error.problem?.code === PROBLEM_CODE.idempotency_key_in_use
}

/** Values for a path's `:name` parts and for its query; one left undefined is left out of the query. */
type Params = Record<string, string | number | undefined>

type RequestOptions = {
  params?: Params
  body?: unknown
  signal?: AbortSignal
  idempotencyKey?: string
  /** The version of the answers this changes, for an endpoint that asks for it. */
  version?: number
}

/** "/applications/:id" with { id: 'ent_qj6jqcqr' } is "/applications/ent_qj6jqcqr". A missing value is a bug, so it throws. */
function fillPath(path: string, params: Params = {}) {
  return path.replace(PATH_PARAM, (_, name: string) => {
    const value = params[name]
    if (value === undefined) throw new Error(`${path} needs a value for :${name}`)

    return encodeURIComponent(value)
  })
}

/** The query string for the endpoint's query parameters, e.g. "?q=mu+t". One the contract refuses is a bug, so it throws. */
function queryFor(endpoint: AnyEndpoint, params: Params = {}) {
  if (!endpoint.query) return ''

  const inPath = new Set([...endpoint.path.matchAll(PATH_PARAM)].map(([, name]) => name))
  const asked = Object.entries(params).flatMap(([name, value]) =>
    value === undefined || inPath.has(name) ? [] : [[name, String(value)]],
  )
  endpoint.query.parse(Object.fromEntries(asked))

  return asked.length ? `?${new URLSearchParams(asked)}` : ''
}

function urlFor(endpoint: AnyEndpoint, params?: Params) {
  const path = `${API_PREFIX}${fillPath(endpoint.path, params)}${queryFor(endpoint, params)}`

  return new URL(path, location.origin).href
}

function headersFor({ method, path, versioned }: AnyEndpoint, options: RequestOptions) {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  // Every POST carries a key; one sent again with the same key (`idempotencyKey`) is written once.
  if (needsIdempotencyKey(method)) headers['Idempotency-Key'] = options.idempotencyKey ?? crypto.randomUUID()
  if (versioned) {
    if (options.version === undefined) throw new Error(`${method} ${path} needs the version it changes`)
    headers['If-Match'] = etagOf(options.version)
  }

  return headers
}

async function toApiError(res: Response) {
  const isJson = (res.headers.get('Content-Type') ?? '').includes('json')
  // Error bodies are part of the contract too: a malformed one is a backend bug.
  const problem = isJson ? Problem.parse(await res.json()) : undefined
  const retryAfter = Number(res.headers.get('Retry-After')) || undefined

  return new ApiError(res.status, problem, retryAfter)
}

/** A successful response must match the contract; anything else is a backend bug, so it fails loudly. */
function checkResponse<Result, Body>(endpoint: Endpoint<Result, Body>, json: unknown) {
  const result = endpoint.response.safeParse(json)
  if (result.success) return result.data

  throw new Error(
    `${endpoint.method} ${endpoint.path} answered with a body its contract doesn’t allow: ${result.error.message}`,
  )
}

// The mock backend answers from a service worker that starts with the page. Until it's listening a
// request would reach the network, so every request waits for it, and the app can draw without it.
// ponytail: one module-level gate, set once at boot; a real backend would drop it.
let backendReady: Promise<unknown> = Promise.resolve()

/** Hold every request until `ready` resolves. main.tsx passes the mock API's start. */
export function waitForBackend(ready: Promise<unknown>) {
  backendReady = ready
}

async function request<Result, Body>(endpoint: Endpoint<Result, Body>, options: RequestOptions = {}) {
  await backendReady

  const res = await fetch(urlFor(endpoint, options.params), {
    method: endpoint.method,
    headers: headersFor(endpoint, options),
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  })

  if (!res.ok) throw await toApiError(res)

  return checkResponse(endpoint, await res.json())
}

/** The app's only way to talk to the backend: every call names an endpoint from the contract. */
export const apiClient = {
  /**
   * Pass a query's `signal` only for data one component alone asks for, like a search. Taking it cancels the request when
   * the last component using it goes, even while the next page's loader waits for the same data, and that page then fails.
   */
  get<Result>(endpoint: Endpoint<Result>, signal?: AbortSignal, params?: Params) {
    return request(endpoint, { signal, params })
  },
  /** For POST, PUT, PATCH and DELETE. Pass the same `idempotencyKey` when retrying a POST, so the write happens once. */
  send<Result, Body>(
    endpoint: Endpoint<Result, Body>,
    body: Body,
    options: { idempotencyKey?: string; params?: Params; version?: number } = {},
  ) {
    return request(endpoint, { body, ...options })
  },
}
