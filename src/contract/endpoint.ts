import type { z } from 'zod'
import type { ServerErrorCode, SharedCode } from './endpoint-errors.ts'
import type { ProblemCode } from './problems.ts'

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/** A POST carries an Idempotency-Key, so sending it again never writes twice; the client, mock and OpenAPI read this. */
export const needsIdempotencyKey = (method: Method) => method === 'POST'

/** A version as If-Match carries it, e.g. `"3"`. */
export const etagOf = (version: number) => `"${version}"`

/** The version an If-Match carries: NaN, which matches none, when it isn't one. */
export const versionIn = (ifMatch: string | null) => Number(ifMatch?.match(/^"(\d+)"$/)?.[1])

/** Every endpoint path is under this. */
export const API_PREFIX = '/api/v1'

/**
 * A path's `:name` parts, e.g. `:id` in "/applications/:id". The client, the mock and the OpenAPI document all read
 * paths with it.
 */
export const PATH_PARAM = /:(\w+)/g

/** Values for a path's `:name` parts, e.g. { id: 'ent_qj6jqcqr' } for "/applications/:id". */
export type PathParams = Record<string, string>

/**
 * Who may call an endpoint: anyone, signed in or not; any signed-in user; or compliance staff only. To a client, someone
 * else's entity or application is a 404.
 */
export type Access = 'public' | 'signed_in' | 'compliance'

/** An error only some endpoints answer, so each of them lists it. */
export type OwnCode = Exclude<ProblemCode, SharedCode | ServerErrorCode>

/** One API endpoint: what it is called with and what it answers. Paths are under API_PREFIX. */
export type Endpoint<Result, Body = undefined, Declared extends OwnCode = OwnCode> = {
  method: Method
  path: string
  access: Access
  summary: string
  /** What the query string may hold: strict, so a parameter it doesn't name is refused rather than ignored. */
  query?: z.ZodObject
  /**
   * It changes answers that have a version, so it must send the one it has seen in If-Match: a 428 without one, and a 412
   * when the answers have changed since.
   */
  versioned?: true
  /** It creates something, so it answers 201 rather than 200. */
  creates?: true
  /** What the request body must be. Absent when it takes none. */
  body?: z.ZodType<Body>
  /** The errors of its own it can answer, which its handler is held to. Those it shares are worked out from the rest. */
  errors?: Declared[]
  response: z.ZodType<Result>
}

/** An endpoint that takes a request body. */
export type EndpointWithBody<Result, Body, Declared extends OwnCode = OwnCode> = Endpoint<Result, Body, Declared> & {
  body: z.ZodType<Body>
}

/** An endpoint that takes a query. */
export type EndpointWithQuery<Result, Query, Declared extends OwnCode = OwnCode> = Endpoint<
  Result,
  undefined,
  Declared
> & { query: z.ZodType<Query> }

/** Any endpoint. Each one in ./endpoints is checked against this, and keeps its own types from its schemas. */
export type AnyEndpoint = Endpoint<unknown, unknown>

/** The status an endpoint answers with when it succeeds; the mock and the OpenAPI document read this. */
export const successStatus = ({ creates }: AnyEndpoint) => (creates ? 201 : 200)
