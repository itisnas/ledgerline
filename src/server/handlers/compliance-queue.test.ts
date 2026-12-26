import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { MU } from '@/server/seeds/entity-ids'
import { failure, getQueue } from '@/test/compliance-calls'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { submitMuAsAndrew } from '@/test/finish-mu'
import { ApiError, apiClient } from '@/web/api/client'

startMockServer()

describe('GET /compliance/queue', () => {
  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await getQueue().then(
      () => undefined,
      (e: ApiError) => e,
    )

    // Assert
    expect(error?.status).toBe(403)
  })

  it('lists the open cases as the spec seeds them, oldest first, with their risk and reviewer', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const queue = await getQueue()

    // Assert
    const open = queue
      .filter((item) => !item.decidedAt)
      .map((item) => [item.entityName, item.status, item.risk, item.reviewer])
    expect(open).toEqual([
      ['Lambda Pay', 'More information needed', 'Low', 'Nadia Karim'],
      ['Kappa Logistics', 'In review', 'Medium', 'Nadia Karim'],
      ['Rho Analytics', 'In review', 'Low', 'Owen Price'],
      ['Sigma Remit', 'Submitted', 'High', undefined],
      ['Omicron Freight', 'Submitted', 'Low', undefined],
    ])
  })

  it('marks Rho’s resubmission with the one field it changed', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const rho = (await getQueue()).find((item) => item.entityName === 'Rho Analytics')

    // Assert
    expect(rho).toMatchObject({ reference: 'APP-2026-0438', resubmittedAt: '2026-12-14T16:20:00Z', changedFields: 1 })
  })

  it('includes 15 applications decided in the last 30 days, and never a draft', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const queue = await getQueue()

    // Assert
    const monthAgo = Date.parse('2026-11-15T12:00:00Z')
    expect(queue.filter((item) => item.decidedAt && Date.parse(item.decidedAt) >= monthAgo)).toHaveLength(15)
    expect(queue.map((item) => item.status)).not.toContain('Draft')
  })
})

describe('a newly submitted application', () => {
  afterEach(() => vi.useRealTimers())

  it('joins the queue as soon as its client submits it, unassigned', async () => {
    // Arrange
    await submitMuAsAndrew()
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const queue = await getQueue()

    // Assert
    const mu = queue.find((item) => item.id === MU)
    expect(mu?.status).toBe('Submitted')
    expect(mu?.reviewer).toBeUndefined()
  })
})

describe('GET /compliance/reviewers', () => {
  it('lists the compliance team with their roles', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const reviewers = await apiClient.get(endpoints.complianceReviewers)

    // Assert
    expect(reviewers).toEqual([
      { name: 'Nadia Karim', title: 'Compliance lead' },
      { name: 'Owen Price', title: 'Compliance analyst' },
    ])
  })

  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const status = await failure(apiClient.get(endpoints.complianceReviewers))

    // Assert
    expect(status).toBe(403)
  })
})
