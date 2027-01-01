import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seenSection } from '@/test/seen'
import { ApiError, apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints, type Application, type DeclarationsAnswers } from '@/contract'
import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import { answerLambdasRequests, answerLambdasRequestsWithANewDateOfBirth } from '@/test/answer-lambda'
import { finishMuSections } from '@/test/finish-mu'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { LAMBDA, MU } from '@/server/seeds/entity-ids'

startMockServer()

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-15T10:00:00Z'))
})

const saveDeclarations = async (answers: DeclarationsAnswers, id = MU) =>
  apiClient.send(endpoints.saveDeclarations, answers, await seenSection(id, 'Declarations and review'))
const submit = (id = MU) => apiClient.send(endpoints.submitApplication, undefined, { params: { id } })
const failureOf = (call: Promise<unknown>) =>
  call.then(
    () => undefined,
    (e: ApiError) => e,
  )

const statusOf = (application: Application, section = 'Declarations and review') =>
  application.sections.find(({ name }) => name === section)?.status

describe('PUT /applications/:id/sections/declarations', () => {
  it('is complete once all three are confirmed, in progress before then, and not started with none', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const one = await saveDeclarations({ accurate: true })
    const all = await saveDeclarations(ALL_DECLARED)
    const none = await saveDeclarations({ accurate: false, authorised: false, notPoliticallyExposed: false })

    // Assert
    expect([statusOf(one), statusOf(all), statusOf(none)]).toEqual(['In progress', 'Complete', 'Not started'])
    expect(all.declarations).toEqual(ALL_DECLARED)
  })
})

describe('POST /applications/:id/submit', () => {
  it('refuses while any section isn’t complete, and names them', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await saveDeclarations(ALL_DECLARED)

    // Act
    const error = await failureOf(submit())

    // Assert
    expect(error?.status).toBe(422)
    expect(error?.problem?.detail).toBe('Complete Company details, People, Verify your identity and Documents first.')
  })

  it('with every section complete, sends it to compliance: the application and its entity are Submitted', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await finishMuSections()
    await saveDeclarations(ALL_DECLARED)

    // Act
    const submitted = await submit()
    const entities = await apiClient.get(endpoints.entities)

    // Assert
    expect([submitted.status, submitted.submittedAt, submitted.sectionsFinishedAt]).toEqual([
      'Submitted',
      '2026-12-15T10:00:15.000Z',
      '2026-12-15T10:00:15.000Z',
    ])
    expect(entities.find((entity) => entity.id === MU)?.status).toBe('Submitted')
  })

  it('isn’t how a sent-back application goes back: that is resubmitting', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await answerLambdasRequests()

    // Act
    const error = await failureOf(submit(LAMBDA))

    // Assert
    expect(error?.status).toBe(409)
  })

  it('can’t be sent twice', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await finishMuSections()
    await saveDeclarations(ALL_DECLARED)
    await submit()

    // Act
    const error = await failureOf(submit())

    // Assert
    expect(error?.status).toBe(409)
  })
})

describe('POST /applications/:id/resubmit', () => {
  const resubmit = (id = LAMBDA) => apiClient.send(endpoints.resubmitApplication, undefined, { params: { id } })

  it('is only for an application compliance sent back', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failureOf(resubmit(MU))

    // Assert
    expect(error?.status).toBe(409)
  })

  it('refuses while a request’s section still needs action, and names them', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failureOf(resubmit())

    // Assert
    expect(error?.status).toBe(422)
    expect(error?.problem?.detail).toBe('Resolve the requests in Documents and People first.')
  })

  it('refuses while a section is unfinished, even with every request answered, and names it', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await answerLambdasRequestsWithANewDateOfBirth()

    // Act
    const error = await failureOf(resubmit())

    // Assert
    expect(error?.status).toBe(422)
    expect(error?.problem?.detail).toBe('Complete People first.')
  })

  it('with every request answered, goes back to the same reviewer: In review again, with no requests', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await answerLambdasRequests()

    // Act
    const resubmitted = await resubmit()
    const entities = await apiClient.get(endpoints.entities)

    // Assert
    expect([resubmitted.status, resubmitted.reviewer, resubmitted.requests]).toEqual(['In review', 'Nadia Karim', []])
    expect(resubmitted.reviewStartedAt).toBe('2026-12-15T10:00:00.000Z')
    expect(entities.find((entity) => entity.id === LAMBDA)?.status).toBe('In review')
  })
})
