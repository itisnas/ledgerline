import type { Problem } from './types'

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

type Method = 'GET' | 'POST' | 'PUT'

type RequestOptions = {
  body?: unknown
  signal?: AbortSignal
  idempotencyKey?: string
}

function urlFor(path: string) {
  return new URL(`${import.meta.env.BASE_URL}api/v1${path}`, location.origin).href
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
  const problem = isJson ? ((await res.json()) as Problem) : undefined
  const retryAfter = Number(res.headers.get('Retry-After')) || undefined
  return new ApiError(res.status, problem, retryAfter)
}

async function request<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  const res = await fetch(urlFor(path), {
    method,
    headers: headersFor(method, options),
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  })
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as T
}

/** The app's only way to talk to the backend. */
export const apiClient = {
  get<T>(path: string, signal?: AbortSignal) {
    return request<T>('GET', path, { signal })
  },
  /** Pass the same `idempotencyKey` when retrying, so the write happens once. */
  post<T>(path: string, body?: unknown, idempotencyKey?: string) {
    return request<T>('POST', path, { body, idempotencyKey })
  },
  put<T>(path: string, body: unknown) {
    return request<T>('PUT', path, { body })
  },
}
