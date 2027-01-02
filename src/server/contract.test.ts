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

const codesNamedIn = (description = '') => ProblemCode.options.filter((code) => description.includes(`\`${code}\``))

const Responses = z.record(z.string(), z.object({ description: z.string().optional() }))
const OperationResponses = z.object({ responses: Responses })

/** The codes the document names for each error status of an endpoint. One that only points elsewhere names none. */
function documentedCodes({ path, method }: AnyEndpoint) {
  const { responses } = OperationResponses.parse(openApiDocument().paths[openApiPath(path)][method.toLowerCase()])
  const errors = Object.entries(responses).filter(([status]) => status !== '200' && status !== 'default')

  return Object.fromEntries(errors.map(([status, { description }]) => [status, codesNamedIn(description)]))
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

  it('the OpenAPI document lists the errors an endpoint shares with others like it, by status', () => {
    // Act
    const errors = {
      publicRead: documentedCodes(endpoints.mfaChallenge),
      search: documentedCodes(endpoints.searchCompaniesHouse),
      versionedSave: documentedCodes(endpoints.saveCompanyDetails),
      compliancePost: documentedCodes(endpoints.approveApplication),
    }

    // Assert
    expect(errors).toEqual({
      publicRead: { '5XX': [] },
      search: { 400: ['invalid_request'], 401: ['signed_out'], '5XX': [] },
      versionedSave: {
        400: ['invalid_request'],
        401: ['signed_out'],
        412: ['version_out_of_date'],
        428: ['version_missing'],
        '5XX': [],
      },
      compliancePost: {
        400: ['invalid_request', 'idempotency_key_missing'],
        401: ['signed_out'],
        403: ['compliance_only'],
        409: ['idempotency_key_in_use'],
        422: ['idempotency_key_reused'],
        '5XX': [],
      },
    })
  })

  it('the OpenAPI document says any endpoint can fail, except the health check and Demo controls', () => {
    // Act
    const { paths, components } = openApiDocument()
    const neverFail = Object.entries(endpoints)
      .filter(([, endpoint]) => !('5XX' in documentedCodes(endpoint)))
      .map(([name]) => name)

    // Assert
    expect(paths['/me'].get).toMatchObject({ responses: { '5XX': { $ref: '#/components/responses/ServerError' } } })
    expect(components.responses.ServerError.headers).toHaveProperty('Retry-After')
    expect(codesNamedIn(components.responses.ServerError.description)).toEqual([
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
