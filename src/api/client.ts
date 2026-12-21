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

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
type Options = {
  body?: unknown
  signal?: AbortSignal
  /** Reuse the same key when retrying a POST, so the write can never happen twice. */
  idempotencyKey?: string
}

const base = () => new URL(`${import.meta.env.BASE_URL}api/v1`, location.origin).href

async function request<T>(method: Method, path: string, { body, signal, idempotencyKey }: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method === 'POST') headers['Idempotency-Key'] = idempotencyKey ?? crypto.randomUUID()

  const res = await fetch(base() + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })
  if (!res.ok) {
    const problem = /json/.test(res.headers.get('Content-Type') ?? '') ? ((await res.json()) as Problem) : undefined
    const retryAfter = Number(res.headers.get('Retry-After')) || undefined
    throw new ApiError(res.status, problem, retryAfter)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

/** The app's only way to talk to the backend. */
export const apiClient = {
  get: <T>(path: string, o?: Omit<Options, 'body' | 'idempotencyKey'>) => request<T>('GET', path, o),
  post: <T>(path: string, body?: unknown, o?: Omit<Options, 'body'>) => request<T>('POST', path, { ...o, body }),
  put: <T>(path: string, body?: unknown, o?: Omit<Options, 'body'>) => request<T>('PUT', path, { ...o, body }),
  patch: <T>(path: string, body?: unknown, o?: Omit<Options, 'body'>) => request<T>('PATCH', path, { ...o, body }),
  delete: <T>(path: string, o?: Omit<Options, 'body'>) => request<T>('DELETE', path, o),
}
