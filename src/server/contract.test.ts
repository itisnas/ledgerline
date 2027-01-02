import { Validator } from '@seriousme/openapi-schema-validator'
import { z } from 'zod'
import { HttpResponse, http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { api } from '@/server/http'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints, ProblemCode, type AnyEndpoint } from '@/contract'
import { openApiDocument, openApiPath } from '@/contract/openapi'
import { ACME } from '@/server/seeds/entity-ids'

const server = startMockServer()

const ErrorResponse = z.object({
  content: z.object({
    'application/problem+json': z.object({
      schema: z.object({
        allOf: z.tuple([
          z.object({ $ref: z.literal('#/components/schemas/Problem') }),
          z.object({ properties: z.object({ code: z.object({ enum: z.array(ProblemCode) }) }) }),
        ]),
      }),
    }),
  }),
})

/** The codes an error response's schema allows. */
function codesOf(response: unknown) {
  const [, { properties }] = ErrorResponse.parse(response).content['application/problem+json'].schema.allOf

  return properties.code.enum
}

const DocumentedOperation = z.object({ operationId: z.string(), responses: z.record(z.string(), z.unknown()) })

const SERVER_ERROR = { $ref: '#/components/responses/ServerError' }

/** What the document says each error status of an endpoint holds: its codes, or where a server error is described. */
function documentedErrors({ path, method }: AnyEndpoint) {
  const { responses } = DocumentedOperation.parse(openApiDocument().paths[openApiPath(path)][method.toLowerCase()])
  const { 200: _success, 201: _created, '5XX': serverError, ...refusals } = responses
  const codes = Object.entries(refusals).map(([status, response]) => [status, codesOf(response)])

  return { ...Object.fromEntries(codes), ...(serverError !== undefined && { '5XX': serverError }) }
}

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

describe('the API contract', () => {
  it('the app refuses a response its contract doesn’t allow, so a backend that drifts fails loudly', async () => {
    // Arrange: an entity without its name, status or role.
    server.use(http.get(api('/entities'), () => HttpResponse.json([{ id: ACME }])))

    // Act
    const result = apiClient.get(endpoints.entities)

    // Assert
    await expect(result).rejects.toThrow('GET /entities answered with a body its contract doesn’t allow')
  })

  it('the app throws rather than ask with a parameter the contract doesn’t name', async () => {
    // Act
    const result = apiClient.get(endpoints.entityPayments, undefined, { id: ACME, stauts: 'failed' })

    // Assert
    await expect(result).rejects.toThrow('stauts')
  })

  it('a request body its contract doesn’t allow gets a 400 that names each bad field', async () => {
    // Act: an unknown speed, and a role change that names no role.
    const response = await sendRaw('PUT', '/__demo/settings', { timeSpeed: 'warp', role: { entityId: ACME } })

    // Assert
    expect(response.status).toBe(400)
    expect(Object.keys((await response.json()).errors).sort()).toEqual(['role.role', 'timeSpeed'])
  })

  it('a body that isn’t JSON gets a 400 that blames the body', async () => {
    // Act
    const response = await fetch(new URL(api('/auth/sign-in'), location.origin), {
      method: 'POST',
      headers: { 'Idempotency-Key': 'not-json' },
      body: 'nope',
    })

    // Assert
    expect(response.status).toBe(400)
    expect(Object.keys((await response.json()).errors)).toEqual(['body'])
  })

  it('the OpenAPI document lists every code an error can have', () => {
    // Act
    const { components } = openApiDocument()

    // Assert
    expect(components.schemas.Problem).toMatchObject({
      properties: { code: { enum: ProblemCode.options } },
      required: expect.arrayContaining(['code']),
    })
  })

  it('the OpenAPI document asks a save of answers for an If-Match header', () => {
    // Act
    const { paths } = openApiDocument()

    // Assert
    expect(paths['/applications/{id}/sections/documents'].put).toMatchObject({
      parameters: expect.arrayContaining([expect.objectContaining({ name: 'If-Match', in: 'header', required: true })]),
    })
  })

  it('the OpenAPI document asks every POST for an Idempotency-Key header', () => {
    // Arrange
    const Operation = z.object({ parameters: z.array(z.object({ name: z.string(), in: z.string() })) })

    // Act
    const document = openApiDocument()

    // Assert
    for (const endpoint of Object.values(endpoints).filter(({ method }) => method === 'POST')) {
      const { parameters } = Operation.parse(document.paths[openApiPath(endpoint.path)].post)
      expect(parameters).toContainEqual({ name: 'Idempotency-Key', in: 'header' })
    }
  })

  it('the OpenAPI document says who may call each endpoint: anyone, a signed-in user or compliance staff', () => {
    // Act
    const { paths } = openApiDocument()

    // Assert
    expect(paths['/auth/sign-in'].post).toMatchObject({ security: [] })
    expect(paths['/entities'].get).toMatchObject({ security: [{ session: [] }] })
    expect(paths['/compliance/queue'].get).toMatchObject({ security: [{ session: ['compliance'] }] })
  })

  it('the OpenAPI document lists every error an endpoint can answer, its own beside those it shares, by status', () => {
    // Act
    const errors = {
      publicRead: documentedErrors(endpoints.mfaChallenge),
      search: documentedErrors(endpoints.searchCompaniesHouse),
      clientsOnly: documentedErrors(endpoints.startApplication),
      versionedSave: documentedErrors(endpoints.saveCompanyDetails),
      compliancePost: documentedErrors(endpoints.approveApplication),
      noneOfItsOwn: documentedErrors(endpoints.complianceQueue),
    }

    // Assert
    expect(errors).toEqual({
      publicRead: { 401: ['no_pending_sign_in'], '5XX': SERVER_ERROR },
      search: { 400: ['invalid_request', 'search_too_short'], 401: ['signed_out'], '5XX': SERVER_ERROR },
      clientsOnly: {
        400: ['idempotency_key_missing'],
        401: ['signed_out'],
        403: ['clients_only'],
        409: ['idempotency_key_in_use'],
        422: ['idempotency_key_reused'],
        '5XX': SERVER_ERROR,
      },
      versionedSave: {
        400: ['invalid_request'],
        401: ['signed_out'],
        404: ['application_not_found'],
        409: ['application_not_editable'],
        412: ['version_out_of_date'],
        422: ['company_not_registered'],
        428: ['version_missing'],
        '5XX': SERVER_ERROR,
      },
      compliancePost: {
        400: ['invalid_request', 'idempotency_key_missing'],
        401: ['signed_out'],
        403: ['compliance_only', 'case_not_yours', 'approval_needs_lead', 'approval_needs_someone_else'],
        404: ['application_not_found'],
        409: ['idempotency_key_in_use', 'case_decided', 'case_sent_back'],
        422: ['idempotency_key_reused', 'case_not_ready'],
        '5XX': SERVER_ERROR,
      },
      noneOfItsOwn: { 401: ['signed_out'], 403: ['compliance_only'], '5XX': SERVER_ERROR },
    })
  })

  it('the OpenAPI document says any endpoint can fail, except the health check and Demo controls', () => {
    // Act
    const { paths, components } = openApiDocument()
    const neverFail = Object.entries(endpoints)
      .filter(([, endpoint]) => !('5XX' in documentedErrors(endpoint)))
      .map(([name]) => name)

    // Assert
    expect(paths['/me'].get).toMatchObject({ responses: { '5XX': SERVER_ERROR } })
    expect(components.responses.ServerError.headers).toHaveProperty('Retry-After')
    expect(codesOf(components.responses.ServerError)).toEqual([
      'internal_error',
      'bad_gateway',
      'unavailable',
      'timed_out',
    ])
    expect(neverFail.toSorted()).toEqual([
      'demoHealth',
      'demoSettings',
      'health',
      'resetDemo',
      'simulateInbound',
      'switchDemoMode',
      'updateDemoHealth',
      'updateDemoSettings',
    ])
  })

  it('the OpenAPI document says an endpoint that creates something answers 201, and every other one 200', () => {
    // Act
    const { paths } = openApiDocument()
    const operations = Object.values(paths)
      .flatMap((methods) => Object.values(methods))
      .map((operation) => DocumentedOperation.parse(operation))
    const answering = (status: string) =>
      operations.filter(({ responses }) => status in responses).map(({ operationId }) => operationId)
    const creating = answering('201').toSorted()

    // Assert
    expect(creating).toEqual([
      'addNote',
      'addPerson',
      'internalTransfer',
      'requestSubAccount',
      'requestVirtualIban',
      'simulateInbound',
      'startApplication',
      'verifyEmail',
    ])
    expect([...answering('200'), ...creating].toSorted()).toEqual(Object.keys(endpoints).toSorted())
  })

  it('the OpenAPI document says a repeated POST is marked as a replay, and no other answer is', () => {
    // Act
    const { paths } = openApiDocument()

    // Assert
    expect(paths['/auth/sign-in'].post).toHaveProperty(['responses', '200', 'headers', 'Idempotent-Replayed'])
    expect(paths['/me'].get).not.toHaveProperty(['responses', '200', 'headers'])
  })

  it('the OpenAPI document is valid OpenAPI 3.1 and lists every endpoint', async () => {
    // Act
    const document = openApiDocument()
    const validation = await new Validator().validate(document)

    // Assert
    expect(validation.errors).toBeUndefined()
    expect(document.openapi).toBe('3.1.0')
    for (const endpoint of Object.values(endpoints)) {
      const path = openApiPath(endpoint.path)
      expect(document.paths[path], path).toHaveProperty(endpoint.method.toLowerCase())
    }
  })

  it('the client puts path parameters into the URL, encoded', async () => {
    // Arrange: capture the path the request reaches.
    let reached = ''
    server.use(
      http.get(api('/applications/:id'), ({ request }) => {
        reached = new URL(request.url).pathname

        return HttpResponse.json({ message: 'stop here' }, { status: 404 })
      }),
    )

    // Act
    await apiClient.get(endpoints.application, undefined, { id: 'a b/c' }).catch(() => undefined)

    // Assert
    expect(reached.endsWith('/applications/a%20b%2Fc')).toBe(true)
  })

  it('the client refuses a path with a parameter left out, rather than call the wrong URL', async () => {
    // Act
    const result = apiClient.get(endpoints.application)

    // Assert
    await expect(result).rejects.toThrow('/applications/:id needs a value for :id')
  })
})
