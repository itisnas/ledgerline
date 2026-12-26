import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { ApiError, apiClient } from '@/web/api/client'

startMockServer()

describe('GET /companies-house/search', () => {
  const search = (q: string) => apiClient.get(endpoints.searchCompaniesHouse, undefined, { q })
  const failure = (q: string) =>
    search(q).then(
      () => undefined,
      (e: ApiError) => e,
    )

  it('needs a signed-in user', async () => {
    // Act
    const error = await failure('Mu Trading')

    // Assert
    expect(error?.status).toBe(401)
  })

  it('finds companies by name, whatever the case, with the register’s details', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const results = await search('mu trad')

    // Assert
    expect(results.map((c) => [c.legalName, c.status])).toEqual([
      ['MU TRADING LTD', 'Active'],
      ['MU TRADING GROUP LIMITED', 'Dissolved'],
    ])
    expect(results[0]).toMatchObject({ companyNumber: '14829377', incorporatedOn: '2021-03-03', town: 'Leeds' })
  })

  it('finds a company by its number', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const results = await search('09917')

    // Assert
    expect(results.map((c) => c.legalName)).toEqual(['MUTRADE SOLUTIONS LTD'])
  })

  it('needs at least 3 characters', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failure('mu')

    // Assert
    expect(error?.status).toBe(400)
  })
})
