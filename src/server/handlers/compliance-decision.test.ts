import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints, type RejectRequest } from '@/contract'
import { KAPPA } from '@/server/seeds/entity-ids'
import { approve, claim, entityOf, failure, reject } from '@/test/compliance-calls'
import { finishReview } from '@/test/finish-review'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { read } from '../store/db'

startMockServer()

describe('POST /compliance/applications/:id/approve', () => {
  it('approves a case with nothing left, on both sides', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await finishReview(KAPPA)

    // Act
    const kappa = await approve(KAPPA)

    // Assert
    expect(kappa.item.status).toBe('Approved')
    expect(read().applications.find((application) => application.id === KAPPA)?.status).toBe('Approved')
    expect(entityOf(KAPPA)?.status).toBe('Approved')
  })

  it('refuses with 422 while a section is unverified or a hit open', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(approve(KAPPA))

    // Assert
    expect(status).toBe(422)
  })

  it('refuses with 403 someone else’s case', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await finishReview(KAPPA)

    // Act
    await signInAs(DEMO_EMAIL.owen)
    const status = await failure(approve(KAPPA))

    // Assert
    expect(status).toBe(403)
  })

  it('holds a High risk case at 1 of 2 until a lead who didn’t give the first approves it', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    await claim('sigma')
    await finishReview('sigma')

    // Act
    const first = await approve('sigma', 'Licence and volumes verified.')
    const again = await failure(approve('sigma'))
    await signInAs(DEMO_EMAIL.nadia)
    const second = await approve('sigma', 'Agree with Owen.')

    // Assert
    expect(first.item.status).toBe('In review')
    expect(first.approvals).toMatchObject([{ by: 'Owen Price', note: 'Licence and volumes verified.' }])
    expect(again).toBe(403)
    expect(second.item).toMatchObject({ status: 'Approved', risk: 'High' })
  })

  it('lets an analyst give the second approval when a lead gave the first: one of the two is a lead', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await claim('sigma')
    await finishReview('sigma')
    await approve('sigma', 'Licence and volumes verified.')

    // Act
    await signInAs(DEMO_EMAIL.owen)
    const second = await approve('sigma', 'Agree with Nadia.')

    // Assert
    expect(second.item).toMatchObject({ status: 'Approved', risk: 'High' })
  })
})

describe('POST /compliance/applications/:id/reject', () => {
  const SOURCE_OF_FUNDS: RejectRequest = {
    reason: 'Source of funds',
    message: 'We couldn’t verify the source of funds for the volumes you expect.',
    note: 'Bank statement doesn’t support £100k–500k a month.',
  }

  it('rejects for good: the client sees the explanation word for word', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await reject(KAPPA, SOURCE_OF_FUNDS)
    await signInAs(DEMO_EMAIL.andrew)
    const kappa = await apiClient.get(endpoints.application, undefined, { id: KAPPA })

    // Assert
    expect(kappa).toMatchObject({ status: 'Rejected', rejectionReason: SOURCE_OF_FUNDS.message })
    expect(entityOf(KAPPA)?.status).toBe('Rejected')
  })

  it('refuses with 403 someone else’s case, and with 409 a decided one', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const notYours = await failure(reject(KAPPA, SOURCE_OF_FUNDS))
    const decided = await failure(reject('kestrel', SOURCE_OF_FUNDS))

    // Assert
    expect([notYours, decided]).toEqual([403, 409])
  })
})

describe('going live', () => {
  const accountsOf = (id: string) => apiClient.get(endpoints.entityAccounts, undefined, { id })

  /** Nadia approves Kappa at 10:12, and Andrew signs back in. */
  async function approveKappa() {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-15T10:12:00Z'))
    await signInAs(DEMO_EMAIL.nadia)
    await finishReview(KAPPA)
    await approve(KAPPA)
    await signInAs(DEMO_EMAIL.andrew)
  }

  afterEach(() => vi.useRealTimers())

  it('shows the client Approved, with no accounts yet, until five seconds have passed', async () => {
    // Arrange
    await approveKappa()
    vi.setSystemTime(new Date('2026-12-15T10:12:04Z'))

    // Act
    const entities = await apiClient.get(endpoints.entities)
    const accounts = await accountsOf(KAPPA)

    // Assert
    expect(entities.find((entity) => entity.id === KAPPA)?.status).toBe('Approved')
    expect(accounts).toEqual([])
  })

  it('then makes it Active, with the client as its Administrator and three empty GBP accounts', async () => {
    // Arrange
    await approveKappa()
    vi.setSystemTime(new Date('2026-12-15T10:12:05Z'))

    // Act
    const entities = await apiClient.get(endpoints.entities)
    const accounts = await accountsOf(KAPPA)

    // Assert
    expect(entities.find((entity) => entity.id === KAPPA)).toMatchObject({
      status: 'Active',
      role: 'Administrator',
    })
    expect(accounts.map(({ name, iban, balances }) => [name, iban, balances])).toEqual([
      ['Operating', expect.stringMatching(/^GB\d\d LDGR 4012 3456 79\d\d \d\d$/), [{ currency: 'GBP', amount: 0 }]],
      ['Payroll', expect.stringMatching(/^GB\d\d LDGR/), [{ currency: 'GBP', amount: 0 }]],
      ['Client funds', expect.stringMatching(/^GB\d\d LDGR/), [{ currency: 'GBP', amount: 0 }]],
    ])
  })

  it('answers 404 for an entity the user can’t see', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const status = await failure(accountsOf(KAPPA))

    // Assert
    expect(status).toBe(404)
  })
})
