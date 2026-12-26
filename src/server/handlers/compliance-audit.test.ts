import { describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import { KAPPA, LAMBDA, MU } from '@/server/seeds/entity-ids'
import { answerLambdasRequests } from '@/test/answer-lambda'
import {
  approve,
  assign,
  check,
  claim,
  failure,
  FALSE_POSITIVE,
  getCase,
  overrideRisk,
  reject,
  requestInfo,
  resolveHit,
} from '@/test/compliance-calls'
import { finishMuSections } from '@/test/finish-mu'
import { finishReview } from '@/test/finish-review'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

const addNote = (id: string, text: string) => apiClient.send(endpoints.addNote, { text }, { params: { id } })

/** The newest entry in the case's own log, as staff see it. */
async function latestEntry(id: string) {
  await signInAs(DEMO_EMAIL.nadia)
  const [entry] = (await getCase(id)).audit

  return entry
}

describe('the audit log', () => {
  it('records a claim, by whom, at the top of the case’s log', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await claim('omicron')

    // Assert
    expect(await latestEntry('omicron')).toMatchObject({
      action: 'Claimed',
      by: 'Nadia Karim',
      entityName: 'Omicron Freight',
      detail: 'Moved to In review',
    })
  })

  it('records an assignment, by the lead, to the reviewer', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await assign('omicron', 'Owen Price')

    // Assert
    expect(await latestEntry('omicron')).toMatchObject({
      action: 'Assigned',
      by: 'Nadia Karim',
      detail: 'To Owen Price',
    })
  })

  it('records the fields a reviewer checks', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await check(KAPPA, [{ section: 'Company details', field: 'website', verdict: 'Verified' }])

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Field verified',
      detail: 'Company details · Website',
      summary: 'Verified Website',
    })
  })

  it('records a resolved hit with its note', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await resolveHit(`${KAPPA}-pep`, FALSE_POSITIVE)

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Hit resolved',
      detail: `PEP · false positive · “${FALSE_POSITIVE.note}”`,
    })
  })

  it('records a lead’s rating with the one it replaced and why', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    const { risk } = await getCase(KAPPA)

    // Act
    await overrideRisk(KAPPA, { rating: 'High', reason: 'New director, no history.' })

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Risk overridden',
      detail: `${risk.override?.rating ?? risk.automatic} to High · “New director, no history.”`,
    })
  })

  it('records a request for more information, naming what it asks for', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await requestInfo(KAPPA, { note: '' })

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Information requested',
      detail: '2 items · registered address, proof of address',
    })
  })

  it('records an approval with its decision note', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await finishReview(KAPPA)

    // Act
    await approve(KAPPA, 'Address confirmed by the client.')

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Approved',
      summary: 'Approved the application',
      detail: expect.stringMatching(/ · “Address confirmed by the client\.”$/),
    })
  })

  it('records a rejection with its reason and internal note, which the client never sees', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await reject(KAPPA, {
      reason: 'Source of funds',
      message: 'We can’t offer you an account.',
      note: 'Funds unclear.',
    })

    // Assert
    expect(await latestEntry(KAPPA)).toMatchObject({
      action: 'Rejected',
      detail: 'Source of funds · “Funds unclear.”',
    })
  })

  it('records a client’s submission, by the client', async () => {
    // Arrange: Andrew finishes Mu Trading's sections.
    vi.useFakeTimers({ toFake: ['Date'] })
    await signInAs(DEMO_EMAIL.andrew)
    await finishMuSections()
    await apiClient.send(endpoints.saveDeclarations, ALL_DECLARED, { params: { id: MU } })

    // Act
    await apiClient.send(endpoints.submitApplication, undefined, { params: { id: MU } })

    // Assert
    expect(await latestEntry(MU)).toMatchObject({
      action: 'Submitted',
      by: 'Andrew Mensah',
      detail: '7 of 7 sections',
    })
  })

  it('records a client’s resubmission, naming what changed', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await answerLambdasRequests()

    // Act
    await apiClient.send(endpoints.resubmitApplication, undefined, { params: { id: LAMBDA } })

    // Assert
    expect(await latestEntry(LAMBDA)).toMatchObject({
      action: 'Client resubmitted',
      by: 'Andrew Mensah',
      detail: expect.stringMatching(/^1 field changed · Documents · Proof of address/),
    })
  })

  it('starts with each seeded case’s history, newest first (canvas CmpWorkspace, Notes and audit)', async () => {
    // Arrange
    const CANVAS_ROWS = [
      'Flagged Registered address',
      'Verified Legal name, Company number, Incorporated, Trading name',
      'Claimed the application',
      'Submitted the application',
    ]
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const { audit } = await getCase(KAPPA)

    // Assert
    const shown = audit.map((entry) => entry.summary).filter((summary) => CANVAS_ROWS.includes(summary))
    expect(shown).toEqual(CANVAS_ROWS)
  })
})

describe('GET /compliance/audit', () => {
  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const status = await failure(apiClient.get(endpoints.complianceAudit))

    // Assert
    expect(status).toBe(403)
  })

  it('lists every case’s entries together, newest first', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await claim('omicron')

    // Act
    const audit = await apiClient.get(endpoints.complianceAudit)

    // Assert
    expect(audit[0]).toMatchObject({ action: 'Claimed', entityName: 'Omicron Freight' })
    expect(new Set(audit.map((entry) => entry.applicationId)).size).toBeGreaterThan(10)
    expect(audit.map((entry) => entry.at)).toEqual(
      audit
        .map((entry) => entry.at)
        .sort()
        .reverse(),
    )
  })
})

describe('POST /compliance/applications/:id/notes', () => {
  it('adds an internal note, by whoever writes it, after the case’s earlier ones', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const kappa = await addNote(KAPPA, 'Spoke to the director: the move was in October.')

    // Assert
    expect(kappa.notes.map((note) => [note.by, note.text])).toEqual([
      ['Owen Price', expect.stringMatching(/^Address on the utility bill/)],
      ['Nadia Karim', expect.stringMatching(/^Agreed\./)],
      ['Owen Price', 'Spoke to the director: the move was in October.'],
    ])
  })

  it('is for compliance staff: a client gets 403', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const status = await failure(addNote(KAPPA, 'Hello'))

    // Assert
    expect(status).toBe(403)
  })

  it('never reaches the client’s application', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await addNote(LAMBDA, 'Internal only.')
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const lambda = await apiClient.get(endpoints.application, undefined, { id: LAMBDA })

    // Assert
    expect(JSON.stringify(lambda)).not.toContain('Internal only.')
  })
})
