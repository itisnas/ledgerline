import { z } from 'zod'
import {
  API_PREFIX,
  endpoints,
  isAlwaysUp,
  needsIdempotencyKey,
  PATH_PARAM,
  Problem,
  PROBLEM_CODE,
  ProblemCode,
  type Access,
  type AnyEndpoint,
} from './index.ts'
import { PROBLEM_STATUS } from './problem-status.ts'

const PROBLEM_CONTENT = { 'application/problem+json': { schema: { $ref: '#/components/schemas/Problem' } } }

/** One response for every error of a status. "Can be", as an endpoint's own codes aren't listed yet. */
const errorResponse = (codes: ProblemCode[]) => ({
  description: `An error, as problem details. Its code can be ${codes.map((code) => `\`${code}\``).join(', ')}.`,
  content: PROBLEM_CONTENT,
})

/** The backend failing, which can happen to any endpoint that isn't always up. */
const SERVER_ERROR = {
  ...errorResponse(ProblemCode.options.filter((code) => PROBLEM_STATUS[code] >= 500)),
  headers: {
    'Retry-After': {
      description: 'Seconds to wait before trying again. Only a 503 has it, and not every one.',
      schema: { type: 'integer' },
    },
  },
}

const REPLAYED_HEADER = {
  'Idempotent-Replayed': {
    description:
      'Sent when this is the first answer to the same Idempotency-Key again, and nothing was written twice. Answers are kept for signed-in callers only.',
    schema: { type: 'string', const: 'true' },
  },
}

/** What a request needs of the session, in OpenAPI's form: none, one, or one of a compliance reviewer. */
const SECURITY: Record<Access, object[]> = {
  public: [],
  signed_in: [{ session: [] }],
  compliance: [{ session: ['compliance'] }],
}

/** Who an endpoint turns away, by who may call it. */
const ACCESS_CODES: Record<Access, ProblemCode[]> = {
  public: [],
  signed_in: [PROBLEM_CODE.signed_out],
  compliance: [PROBLEM_CODE.signed_out, PROBLEM_CODE.compliance_only],
}

const IDEMPOTENCY_CODES = [
  PROBLEM_CODE.idempotency_key_missing,
  PROBLEM_CODE.idempotency_key_in_use,
  PROBLEM_CODE.idempotency_key_reused,
]

const VERSION_CODES = [PROBLEM_CODE.version_out_of_date, PROBLEM_CODE.version_missing]

/** OpenAPI can't say "no credential is sent", so this is the cookie a real backend would use, and says so. */
const SESSION_SCHEME = {
  type: 'apiKey',
  in: 'cookie',
  name: 'session',
  description:
    'The session that signing in starts. This demo sends no cookie: its mock backend runs in the browser and remembers there who is signed in. A real backend would set this one, HttpOnly.',
}

const json = (schema: z.ZodType, io: 'input' | 'output') => ({ schema: z.toJSONSchema(schema, { io }) })

function requestBodyOf(body: z.ZodType) {
  return { required: true, content: { 'application/json': json(body, 'input') } }
}

/** "/applications/:id" in OpenAPI's form: "/applications/{id}". */
export const openApiPath = (path: string) => path.replace(PATH_PARAM, '{$1}')

/** Its schema is what the value reads as, e.g. an integer, though a query string holds only text. */
const queryParameter = ([name, schema]: [string, z.ZodType]) => ({
  name,
  in: 'query',
  required: !schema.safeParse(undefined).success,
  schema: z.toJSONSchema(schema, { io: 'output' }),
})

function parametersOf(endpoint: AnyEndpoint) {
  const parameter = (place: 'path' | 'header') => (name: string) => ({
    name,
    in: place,
    required: true,
    schema: { type: 'string' },
  })
  const inPath = [...endpoint.path.matchAll(PATH_PARAM)].map(([, name]) => name)
  const inHeader = [
    ...(needsIdempotencyKey(endpoint.method) ? ['Idempotency-Key'] : []),
    ...(endpoint.versioned ? ['If-Match'] : []),
  ]

  return [
    ...inPath.map(parameter('path')),
    ...Object.entries(endpoint.query?.shape ?? {}).map(queryParameter),
    ...inHeader.map(parameter('header')),
  ]
}

/** The refusals an endpoint shares with every other like it, so no endpoint lists them. */
const sharedCodes = ({ method, access, body, query, versioned }: AnyEndpoint): ProblemCode[] => [
  ...(body || query ? [PROBLEM_CODE.invalid_request] : []),
  ...(needsIdempotencyKey(method) ? IDEMPOTENCY_CODES : []),
  ...ACCESS_CODES[access],
  ...(versioned ? VERSION_CODES : []),
]

/** One response per status, as OpenAPI allows no more, each listing its codes. */
function errorResponses(codes: ProblemCode[]) {
  const statuses = new Set(codes.map((code) => PROBLEM_STATUS[code]))

  return Object.fromEntries(
    [...statuses].map((status) => [status, errorResponse(codes.filter((code) => PROBLEM_STATUS[code] === status))]),
  )
}

function responsesOf(endpoint: AnyEndpoint) {
  return {
    '200': {
      description: 'Success.',
      ...(needsIdempotencyKey(endpoint.method) && { headers: REPLAYED_HEADER }),
      content: { 'application/json': json(endpoint.response, 'output') },
    },
    ...errorResponses(sharedCodes(endpoint)),
    ...(!isAlwaysUp(endpoint.path) && { '5XX': { $ref: '#/components/responses/ServerError' } }),
    default: { description: 'Any other error, as problem details.', content: PROBLEM_CONTENT },
  }
}

function operation(name: string, endpoint: AnyEndpoint) {
  const parameters = parametersOf(endpoint)

  return {
    operationId: name,
    summary: endpoint.summary,
    security: SECURITY[endpoint.access],
    ...(parameters.length > 0 && { parameters }),
    ...(endpoint.body && { requestBody: requestBodyOf(endpoint.body) }),
    responses: responsesOf(endpoint),
  }
}

/** Every endpoint in the contract, as an OpenAPI 3.1 document. Built into the site as openapi.json. */
export function openApiDocument() {
  const paths: Record<string, Record<string, object>> = {}
  for (const [name, endpoint] of Object.entries(endpoints)) {
    const path = openApiPath(endpoint.path)
    paths[path] = { ...paths[path], [endpoint.method.toLowerCase()]: operation(name, endpoint) }
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'Ledgerline API',
      version: '1.0.0',
      description: 'The API of Ledgerline, a demo business-banking app. Mock Service Worker serves it in the browser.',
    },
    servers: [{ url: API_PREFIX }],
    paths,
    components: {
      schemas: { Problem: z.toJSONSchema(Problem) },
      responses: { ServerError: SERVER_ERROR },
      securitySchemes: { session: SESSION_SCHEME },
    },
  }
}
