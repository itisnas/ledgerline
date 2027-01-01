import { z } from 'zod'
import { API_PREFIX, endpoints, needsIdempotencyKey, PATH_PARAM, Problem, type AnyEndpoint } from './index.ts'

const PROBLEM_REF = { $ref: '#/components/schemas/Problem' }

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

function operation(name: string, endpoint: AnyEndpoint) {
  const parameters = parametersOf(endpoint)

  return {
    operationId: name,
    summary: endpoint.summary,
    ...(parameters.length > 0 && { parameters }),
    ...(endpoint.body && { requestBody: requestBodyOf(endpoint.body) }),
    responses: {
      '200': { description: 'Success.', content: { 'application/json': json(endpoint.response, 'output') } },
      default: {
        description: 'An error, as problem details.',
        content: { 'application/problem+json': { schema: PROBLEM_REF } },
      },
    },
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
    components: { schemas: { Problem: z.toJSONSchema(Problem) } },
  }
}
