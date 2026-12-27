import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ACME, DELTA, MU, NU } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { ApiError, apiClient } from '@/web/api/client'

startMockServer()

const previewOf = (id: string) => apiClient.get(endpoints.entityPreview, undefined, { id })

describe('an entity’s banking preview (canvas EntityMu)', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.andrew))

  it('never holds a bank detail, real or fake', async () => {
    // Act
    const preview = await previewOf(MU)

    // Assert
    expect(JSON.stringify(preview)).not.toMatch(/iban|beneficiary|LDGR|GB\d\d/i)
  })

  it.each([
    ['a live entity', ACME],
    ['an inactive one', DELTA],
    ['a rejected application', NU],
  ])('is 404 for %s, which has no preview', async (_status, id) => {
    // Act
    const error = await previewOf(id).then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(404)
  })
})
