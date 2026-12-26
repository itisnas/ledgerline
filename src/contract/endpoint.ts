import type { z } from 'zod'

export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

/** A POST carries an Idempotency-Key, so sending it again never writes twice; the client, mock and OpenAPI read this. */
export const needsIdempotencyKey = (method: Method) => method === 'POST'

/** Every endpoint path is under this, relative to the site's base URL. */
export const API_PREFIX = 'api/v1'

/**
 * A path's `:name` parts, e.g. `:id` in "/applications/:id". The client, the mock and the OpenAPI document all read
 * paths with it.
 */
export const PATH_PARAM = /:(\w+)/g

/**
 * Values for a path's `:name` parts, e.g. { id: 'ent_qj6jqcqr' } for "/applications/:id", and for its query, e.g. { q: 'mu t' }.
 */
export type PathParams = Record<string, string>

/** One API endpoint: what it is called with and what it answers. Paths are under API_PREFIX. */
export type Endpoint<Result, Body = undefined> = {
  method: Method
  path: string
  summary: string
  /** The query string's parameter names, e.g. ['q']. Each is required. */
  query?: readonly string[]
  /** What the request body must be. Absent when it takes none. */
  body?: z.ZodType<Body>
  response: z.ZodType<Result>
}

/** An endpoint that takes a request body. */
export type EndpointWithBody<Result, Body> = Endpoint<Result, Body> & { body: z.ZodType<Body> }

/** Any endpoint. Each one in ./endpoints is checked against this, and keeps its own types from its schemas. */
export type AnyEndpoint = Endpoint<unknown, unknown>
