import { z } from 'zod'
import { API_PREFIX, endpoints, Problem, type Endpoint } from './contract'

const PROBLEM_REF = { $ref: '#/components/schemas/Problem' }

const json = (schema: z.ZodType, io: 'input' | 'output') => ({ schema: z.toJSONSchema(schema, { io }) })

function requestBodyOf(body: z.ZodType) {
  return { required: true, content: { 'application/json': json(body, 'input') } }
}

function operation(name: string, endpoint: Endpoint<unknown, unknown>) {
  return {
    operationId: name,
    summary: endpoint.summary,
    ...(endpoint.body && { requestBody: requestBodyOf(endpoint.body) }),
    responses: {
      '200': { description: 'Success.', content: { 'application/json': json(endpoint.response, 'output') } },
      default: { description: 'An error, as problem details.', content: { 'application/problem+json': { schema: PROBLEM_REF } } },
    },
  }
}

/** Every endpoint in the contract, as an OpenAPI 3.1 document. Built into the site as openapi.json. */
export function openApiDocument() {
  const paths: Record<string, Record<string, object>> = {}
  for (const [name, endpoint] of Object.entries(endpoints)) {
    paths[endpoint.path] = { ...paths[endpoint.path], [endpoint.method.toLowerCase()]: operation(name, endpoint) }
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
