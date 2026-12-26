import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { MU, NU } from '@/server/seeds/entity-ids'
import { assign, claim, entityOf, failure } from '@/test/compliance-calls'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { submitMuAsAndrew } from '@/test/finish-mu'

startMockServer()

describe('POST /compliance/applications/:id/claim', () => {
  afterEach(() => vi.useRealTimers())

  it('puts an unassigned case in review with whoever claims it', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const item = await claim('omicron')

    // Assert
    expect(item).toMatchObject({ entityName: 'Omicron Freight', status: 'In review', reviewer: 'Owen Price' })
  })

  it('moves the client’s side too: their entity is In review', async () => {
    // Arrange
    await submitMuAsAndrew()
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await claim(MU)

    // Assert
    expect(entityOf(MU)?.status).toBe('In review')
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

  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const status = await failure(claim('omicron'))

    // Assert
    expect(status).toBe(403)
  })
})

describe('POST /compliance/applications/:id/assign', () => {
  it('lets a lead give an unassigned case to a reviewer: in review with them', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const item = await assign('sigma', 'Owen Price')

    // Assert
    expect(item).toMatchObject({ entityName: 'Sigma Remit', status: 'In review', reviewer: 'Owen Price' })
  })

  it('records who gave the case to its reviewer, and when', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const item = await assign('sigma', 'Owen Price')

    // Assert
    expect(item.assignment?.by).toBe('Nadia Karim')
    expect(item.assignment?.at).toBeDefined()
  })

  it('refuses an analyst with 403: only leads assign', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const status = await failure(assign('sigma', 'Owen Price'))

    // Assert
    expect(status).toBe(403)
  })

  it('refuses someone not on the compliance team with 422', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(assign('sigma', 'Andrew Mensah'))

    // Assert
    expect(status).toBe(422)
  })

  it('refuses a decided case with 409', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(assign(NU, 'Owen Price'))

    // Assert
    expect(status).toBe(409)
  })
})
