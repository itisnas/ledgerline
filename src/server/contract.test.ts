import { Validator } from '@seriousme/openapi-schema-validator'
import { z } from 'zod'
import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { handlers } from '@/server/handlers'
import { reset } from '@/server/store/db'
import { api } from '@/server/http'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, DEMO_PASSWORD, endpoints, type Endpoint } from '@/contract'
import { openApiDocument, openApiPath } from '@/contract/openapi'
import { ACME } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(async () => {
  reset()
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

  it('a request body its contract doesn’t allow gets a 400 that names each bad field', async () => {
    // Act: an unknown speed, and a role change that names no role.
    const response = await sendRaw('PUT', '/__demo/settings', { timeSpeed: 'warp', role: { entityId: ACME } })

    // Assert
    expect(response.status).toBe(400)
    expect(Object.keys((await response.json()).errors).sort()).toEqual(['role.role', 'timeSpeed'])
  })

  it('every mock read endpoint answers with a body its contract allows', async () => {
    // Arrange
    const { mfaChallenge, me, health, entities, activity, demoHealth, demoSettings } = endpoints
    const reads: Endpoint<unknown>[] = [mfaChallenge, me, health, entities, activity, demoHealth, demoSettings]
    await sendRaw('POST', '/auth/sign-in', { email: DEMO_EMAIL.andrew, password: DEMO_PASSWORD })

    // Act
    const results = await Promise.allSettled(reads.map((endpoint) => apiClient.get(endpoint)))

    // Assert
    expect(results.filter((result) => result.status === 'rejected')).toEqual([])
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

  it('a path parameter appears in OpenAPI’s braces, as a required string', () => {
    // Act
    const read = openApiDocument().paths['/applications/{id}']

    // Assert
    expect(read.get).toHaveProperty('parameters', [
      { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
    ])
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
