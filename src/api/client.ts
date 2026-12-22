import { API_PREFIX, PATH_PARAM, Problem, type Endpoint, type Method } from './contract'

/** A 401: nobody is signed in, or the step this answers (a sign-in, a sign-up) has gone. */
export function isUnauthorized(error: unknown) {
  return error instanceof ApiError && error.status === 401
}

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

/** Values for a path's `:name` parts, e.g. { id: 'mu' } for "/applications/:id". */
export type PathParams = Record<string, string>

type RequestOptions = {
  params?: PathParams
  body?: unknown
  signal?: AbortSignal
  idempotencyKey?: string
}

/** "/applications/:id" with { id: 'mu' } is "/applications/mu". A missing value is a bug, so it throws. */
function fillPath(path: string, params: PathParams = {}) {
  return path.replace(PATH_PARAM, (_, name: string) => {
    const value = params[name]
    if (value === undefined) throw new Error(`${path} needs a value for :${name}`)
    return encodeURIComponent(value)
  })
}

function urlFor(path: string, params?: PathParams) {
  return new URL(`${import.meta.env.BASE_URL}${API_PREFIX}${fillPath(path, params)}`, location.origin).href
}

function headersFor(method: Method, options: RequestOptions) {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  // Every POST carries a key, so a retried write can never happen twice.
  if (method === 'POST') headers['Idempotency-Key'] = options.idempotencyKey ?? crypto.randomUUID()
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
  throw new Error(`${endpoint.method} ${endpoint.path} answered with a body its contract doesn’t allow: ${result.error.message}`)
}

async function request<Result, Body>(endpoint: Endpoint<Result, Body>, options: RequestOptions = {}) {
  const res = await fetch(urlFor(endpoint.path, options.params), {
    method: endpoint.method,
    headers: headersFor(endpoint.method, options),
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  })
  if (!res.ok) throw await toApiError(res)
  return checkResponse(endpoint, await res.json())
}

/** The app's only way to talk to the backend: every call names an endpoint from the contract. */
export const apiClient = {
  get<Result>(endpoint: Endpoint<Result>, signal?: AbortSignal, params?: PathParams) {
    return request(endpoint, { signal, params })
  },
  /** For POST and PUT. Pass the same `idempotencyKey` when retrying a POST, so the write happens once. */
  send<Result, Body>(endpoint: Endpoint<Result, Body>, body: Body, options: { idempotencyKey?: string; params?: PathParams } = {}) {
    return request(endpoint, { body, ...options })
  },
}
