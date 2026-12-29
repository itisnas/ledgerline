import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { MU } from '@/server/seeds/entity-ids'
import { getQueue } from '@/test/compliance-calls'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { submitMuAsAndrew } from '@/test/finish-mu'

startMockServer()

describe('GET /compliance/queue', () => {
  it('lists the open cases as the spec seeds them, oldest first, with their risk and reviewer', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const queue = await getQueue()

    // Assert
    const open = queue
      .filter((item) => !item.decidedAt)
      .map((item) => [item.entityName, item.status, item.risk, item.reviewer?.name])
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
