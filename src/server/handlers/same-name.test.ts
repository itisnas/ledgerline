import { describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type Me } from '@/contract'
import { approve, check, claim, failure, getCase } from '@/test/compliance-calls'
import { finishReview } from '@/test/finish-review'
import { submitMuAsAndrew } from '@/test/finish-mu'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { ACME, KAPPA, MU } from '../seeds/entity-ids'
import { NADIA } from '../seeds/user-ids'
import { write } from '../store/db'
import { addUser } from '../store/users'

startMockServer()

/** An analyst who shares the lead's name. */
const OTHER_NADIA: Me = {
  id: 'u-other-nadia',
  name: 'Nadia Karim',
  email: 'other.nadia@ledgerline.test',
  kind: 'compliance',
  title: 'compliance_analyst',
}

const waitingAtAcme = async () =>
  (await apiClient.get(endpoints.entities)).find(({ id }) => id === ACME)?.awaitingApproval

describe('two people with one name', () => {
  it('can’t work on each other’s cases', async () => {
    // Arrange: Kappa is the first Nadia's.
    addUser(OTHER_NADIA)
    await signInAs(OTHER_NADIA.email)

    // Act
    const status = await failure(check(KAPPA, [{ section: 'documents', field: 'incorporation', verdict: 'verified' }]))

    // Assert
    expect(status).toBe(403)
  })

  it('count as the two people a High risk case needs', async () => {
    // Arrange
    addUser(OTHER_NADIA)
    await signInAs(OTHER_NADIA.email)
    await claim('sigma')
    await finishReview('sigma')
    await approve('sigma')
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const sigma = await approve('sigma')

    // Assert
    expect(sigma.item.status).toBe('approved')
  })

  it('are told apart in the audit log, a client who takes a reviewer’s name too', async () => {
    // Arrange
    write((db) => {
      db.users = db.users.map((user) => (user.email === DEMO_EMAIL.andrew ? { ...user, name: 'Nadia Karim' } : user))
    })
    await submitMuAsAndrew()
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const { audit } = await getCase(MU)

    // Assert
    expect(audit[0]).toMatchObject({ action: 'submitted', by: { id: 'u-andrew', name: 'Nadia Karim' } })
  })
})

describe('a payment by someone who shares an approver’s name', () => {
  it('still waits for that approver', async () => {
    // Arrange: Sara made payments that wait at Acme.
    await signInAs(DEMO_EMAIL.andrew)
    const before = await waitingAtAcme()
    write((db) => {
      db.users = db.users.map((user) => (user.email === DEMO_EMAIL.andrew ? { ...user, name: 'Sara Okafor' } : user))
    })

    // Act
    const after = await waitingAtAcme()

    // Assert
    expect(after).toEqual(before)
  })
})

describe('a client’s application', () => {
  it('names its reviewer without giving their id', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act: as it was sent, before the app's client drops what the contract doesn't name.
    const body = await (await sendRaw('GET', `/applications/${KAPPA}`)).text()

    // Assert
    expect(body).toContain(NADIA.name)
    expect(body).not.toContain(NADIA.id)
  })
})
