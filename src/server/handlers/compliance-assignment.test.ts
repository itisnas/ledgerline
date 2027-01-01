import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { MU, NU } from '@/server/seeds/entity-ids'
import { assign, claim, entityOf, failure } from '@/test/compliance-calls'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { submitMuAsAndrew } from '@/test/finish-mu'
import { ANDREW_ID, NADIA, OWEN } from '../seeds/user-ids'

startMockServer()

describe('POST /compliance/applications/:id/claim', () => {
  it('puts an unassigned case in review with whoever claims it', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const item = await claim('omicron')

    // Assert
    expect(item).toMatchObject({ entityName: 'Omicron Freight', status: 'in_review', reviewer: OWEN })
  })

  it('moves the client’s side too: their entity is In review', async () => {
    // Arrange
    await submitMuAsAndrew()
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await claim(MU)

    // Assert
    expect(entityOf(MU)?.status).toBe('in_review')
  })

  it('refuses a case someone has already claimed with 409', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(claim('rho'))

    // Assert
    expect(status).toBe(409)
  })

  it('refuses a decided case with 409', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(claim(NU))

    // Assert
    expect(status).toBe(409)
  })

  it('answers 404 for an application compliance can’t see', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(claim(MU))

    // Assert
    expect(status).toBe(404)
  })
})

describe('POST /compliance/applications/:id/assign', () => {
  it('lets a lead give an unassigned case to a reviewer: in review with them', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const item = await assign('sigma', OWEN.id)

    // Assert
    expect(item).toMatchObject({ entityName: 'Sigma Remit', status: 'in_review', reviewer: OWEN })
  })

  it('records who gave the case to its reviewer, and when', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const item = await assign('sigma', OWEN.id)

    // Assert
    expect(item.assignment?.by).toEqual(NADIA)
    expect(item.assignment?.at).toBeDefined()
  })

  it('refuses an analyst with 403: only leads assign', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const status = await failure(assign('sigma', OWEN.id))

    // Assert
    expect(status).toBe(403)
  })

  it('refuses someone not on the compliance team with 422', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(assign('sigma', ANDREW_ID))

    // Assert
    expect(status).toBe(422)
  })

  it('refuses a decided case with 409', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(assign(NU, OWEN.id))

    // Assert
    expect(status).toBe(409)
  })
})
