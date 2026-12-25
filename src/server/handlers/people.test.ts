import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import {
  DEMO_EMAIL,
  endpoints,
  type Application,
  type BusinessKind,
  type EntityTypeAnswers,
  type PersonDetails,
  type PersonRole,
} from '@/contract'
import { signInAs } from '@/test/session'
import { reset } from '../store/db'
import { handlers } from './index'
import { KAPPA, MU } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => {
  reset()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-15T10:00:00Z'))
})

afterEach(() => vi.useRealTimers())

const DANIEL: PersonDetails = {
  roles: ['Director', 'Signatory'],
  firstName: 'Daniel',
  lastName: 'Hale',
  dateOfBirth: '1985-06-02',
  nationality: 'United Kingdom',
  email: 'daniel.hale@mutrading.co.uk',
  mobileCode: '+44',
  mobileNumber: '7700 900817',
  homeAddress: '14 Wharf Road, London N1 7GR',
}

const addPerson = (details: PersonDetails, id = MU) => apiClient.send(endpoints.addPerson, details, { params: { id } })
const updatePerson = (personId: string, details: PersonDetails) =>
  apiClient.send(endpoints.updatePerson, details, { params: { id: MU, personId } })
const removePerson = (personId: string) =>
  apiClient.send(endpoints.removePerson, undefined, { params: { id: MU, personId } })
const sendIdCheck = (personId: string, id = MU) =>
  apiClient.send(endpoints.sendIdCheck, undefined, { params: { id, personId } })
const saveEntityType = (id: string, answers: EntityTypeAnswers) =>
  apiClient.send(endpoints.saveEntityType, answers, { params: { id } })
const getMu = () => apiClient.get(endpoints.application, undefined, { id: MU })
const failureOf = (call: Promise<unknown>) =>
  call.then(
    () => undefined,
    (e: ApiError) => e,
  )

const peopleStatus = (application: Application) =>
  application.sections.find((section) => section.name === 'People')?.status
const personNamed = (application: Application, firstName: string) => {
  const person = application.people.find((candidate) => candidate.firstName === firstName)
  if (!person) throw new Error(`${firstName} isn’t on ${application.entityName}`)

  return person
}

describe('Mu Trading’s people, as seeded', () => {
  it('match the canvas: you first, then Kenji, Amara and Ben', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const mu = await getMu()

    // Assert
    expect(mu.people.map((p) => [p.firstName, p.roles, p.ownership, p.idCheck])).toEqual([
      ['Andrew', ['Director', 'Signatory'], undefined, 'In progress'],
      ['Kenji', ['Director', 'Owner'], 60, 'Verified'],
      ['Amara', ['Director', 'Owner', 'Signatory'], 40, 'Link sent'],
      ['Ben', ['Signatory'], undefined, 'Not sent'],
    ])
    expect(personNamed(mu, 'Andrew').isYou).toBe(true)
  })
})

describe('POST /applications/:id/people', () => {
  it('needs a signed-in user', async () => {
    // Act
    const error = await failureOf(addPerson(DANIEL))

    // Assert
    expect(error?.status).toBe(401)
  })

  it('adds the person with their ID check not sent', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const mu = await addPerson(DANIEL)

    // Assert
    expect(personNamed(mu, 'Daniel')).toMatchObject({ ...DANIEL, isYou: false, idCheck: 'Not sent' })
    expect(mu.savedAt).toBe('2026-12-15T10:00:00.000Z')
  })

  it('names each detail that is missing or wrong', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const blank: PersonDetails = {
      roles: [],
      firstName: ' ',
      lastName: '',
      dateOfBirth: '',
      email: 'daniel',
      mobileCode: '+44',
      mobileNumber: '',
      homeAddress: '',
    }

    // Act
    const error = await failureOf(addPerson(blank))

    // Assert
    expect(error?.status).toBe(422)
    expect(Object.keys(error?.problem?.errors ?? {})).toEqual([
      'roles',
      'firstName',
      'lastName',
      'dateOfBirth',
      'nationality',
      'email',
      'mobileNumber',
      'homeAddress',
    ])
  })

  it('a date of birth in the future is wrong', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failureOf(addPerson({ ...DANIEL, dateOfBirth: '2027-01-01' }))

    // Assert
    expect(error?.problem?.errors).toEqual({ dateOfBirth: expect.any(String) })
  })

  it('an owner holds between 25% and 100%', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const owner: PersonDetails = { ...DANIEL, roles: ['Owner'] }

    // Act
    const errors = await Promise.all(
      [undefined, 24, 101].map((ownership) => failureOf(addPerson({ ...owner, ownership }))),
    )

    // Assert
    expect(errors.map((error) => Object.keys(error?.problem?.errors ?? {}))).toEqual([
      ['ownership'],
      ['ownership'],
      ['ownership'],
    ])
  })

  it('keeps no share for someone who isn’t an owner', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const mu = await addPerson({ ...DANIEL, ownership: 30 })

    // Assert
    expect(personNamed(mu, 'Daniel').ownership).toBeUndefined()
  })

  it('can’t change an application that is with compliance', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failureOf(addPerson(DANIEL, KAPPA))

    // Assert
    expect(error?.status).toBe(409)
  })

  it('refuses a role the business doesn’t have: a sole trader has no director', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await saveEntityType(MU, { business: 'Sole trader' })

    // Act
    const error = await failureOf(addPerson(DANIEL))

    // Assert
    expect(error?.status).toBe(422)
    expect(error?.problem?.errors).toEqual({ roles: 'Choose only the roles this business has' })
  })
})

describe('PUT /applications/:id/people/:personId', () => {
  it('changes the person’s details, keeping their ID check', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const kenji = personNamed(await getMu(), 'Kenji')

    // Act
    const mu = await updatePerson(kenji.id, { ...kenji, ownership: 70 })

    // Assert
    expect(personNamed(mu, 'Kenji')).toMatchObject({ ownership: 70, idCheck: 'Verified' })
  })

  it('new identity details or email need a new check, so the check starts again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const kenji = personNamed(await getMu(), 'Kenji')

    // Act
    const mu = await updatePerson(kenji.id, { ...kenji, email: 'kenji@mori.jp' })

    // Assert
    expect(personNamed(mu, 'Kenji')).toMatchObject({ email: 'kenji@mori.jp', idCheck: 'Not sent' })
    expect(personNamed(mu, 'Kenji').idCheckChangedAt).toBeUndefined()
  })

  it('a person who isn’t on the application is not found', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failureOf(updatePerson('nobody', DANIEL))

    // Assert
    expect(error?.status).toBe(404)
  })
})

describe('DELETE /applications/:id/people/:personId', () => {
  it('takes the person off the application', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const ben = personNamed(await getMu(), 'Ben')

    // Act
    const mu = await removePerson(ben.id)

    // Assert
    expect(mu.people.map((p) => p.firstName)).toEqual(['Andrew', 'Kenji', 'Amara'])
  })

  it('can’t take off the signed-in user', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const andrew = personNamed(await getMu(), 'Andrew')

    // Act
    const error = await failureOf(removePerson(andrew.id))

    // Assert
    expect(error?.status).toBe(409)
  })
})

describe('POST /applications/:id/people/:personId/id-check', () => {
  it('sends the link, and the check is verified 15 seconds later', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const ben = personNamed(await getMu(), 'Ben')

    // Act
    const sent = await sendIdCheck(ben.id)
    vi.setSystemTime(new Date('2026-12-15T10:00:14Z'))
    const before = await getMu()
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))
    const after = await getMu()

    // Assert
    expect(personNamed(sent, 'Ben')).toMatchObject({
      idCheck: 'Link sent',
      idCheckChangedAt: '2026-12-15T10:00:00.000Z',
    })
    expect(personNamed(before, 'Ben').idCheck).toBe('Link sent')
    expect(personNamed(after, 'Ben')).toMatchObject({
      idCheck: 'Verified',
      idCheckChangedAt: '2026-12-15T10:00:15.000Z',
    })
  })

  it('a passed check records its liveness score and when the ID document expires', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const ben = personNamed(await getMu(), 'Ben')
    await sendIdCheck(ben.id)
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Act
    const passed = personNamed(await getMu(), 'Ben')

    // Assert
    expect(passed).toMatchObject({ idCheck: 'Verified', liveness: 0.97, documentExpiresOn: '2031-03-14' })
  })

  it('with Fast time speed, the check finishes after 3 seconds', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.updateDemoSettings, { timeSpeed: 'fast' })
    const ben = personNamed(await getMu(), 'Ben')

    // Act
    await sendIdCheck(ben.id)
    vi.setSystemTime(new Date('2026-12-15T10:00:03Z'))
    const mu = await getMu()

    // Assert
    expect(personNamed(mu, 'Ben').idCheck).toBe('Verified')
  })

  it('with ID checks set to fail in Demo controls, the check fails and says why; a new link can be sent', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.updateDemoSettings, { idChecks: 'fail' })
    const amara = personNamed(await getMu(), 'Amara')
    await sendIdCheck(amara.id)
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Act
    const failed = personNamed(await getMu(), 'Amara')
    const resent = personNamed(await sendIdCheck(amara.id), 'Amara')

    // Assert
    expect(failed).toMatchObject({ idCheck: 'Failed', idCheckProblem: 'Photo didn’t match the ID', liveness: 0.41 })
    expect(failed.documentExpiresOn).toBeUndefined()
    expect(resent.idCheck).toBe('Link sent')
    expect([resent.idCheckProblem, resent.liveness]).toEqual([undefined, undefined])
  })

  it('can’t send one to the signed-in user, who verifies in Section 5', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const andrew = personNamed(await getMu(), 'Andrew')

    // Act
    const error = await failureOf(sendIdCheck(andrew.id))

    // Assert
    expect(error?.status).toBe(409)
  })

  it('can’t send one to someone already verified', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const kenji = personNamed(await getMu(), 'Kenji')

    // Act
    const error = await failureOf(sendIdCheck(kenji.id))

    // Assert
    expect(error?.status).toBe(409)
  })
})

const LEAD_ROLES: { business: BusinessKind; role: PersonRole }[] = [
  { business: 'Sole trader', role: 'Proprietor' },
  { business: 'LLP or partnership', role: 'Partner' },
]

describe('the People section’s status', () => {
  it('is complete once everyone else is verified, with a director and no more than 100% owned', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const mu = await getMu()
    await sendIdCheck(personNamed(mu, 'Amara').id)
    await sendIdCheck(personNamed(mu, 'Ben').id)

    // Act
    const sent = await getMu()
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))
    const verified = await getMu()

    // Assert
    expect(peopleStatus(sent)).toBe('In progress')
    expect(peopleStatus(verified)).toBe('Complete')
  })

  it('stays in progress while ownership adds up to more than 100%, even with everyone verified', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const seeded = await getMu()
    await sendIdCheck(personNamed(seeded, 'Amara').id)
    await sendIdCheck(personNamed(seeded, 'Ben').id)
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))
    const kenji = personNamed(await getMu(), 'Kenji')

    // Act
    const mu = await updatePerson(kenji.id, { ...kenji, ownership: 70 })

    // Assert
    expect(peopleStatus(mu)).toBe('In progress')
  })

  it.each(LEAD_ROLES)('a $business is complete with a verified $role', async ({ business, role }) => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await apiClient.send(endpoints.startApplication, undefined)
    await saveEntityType(draft.id, { business })
    const added = await addPerson({ ...DANIEL, roles: [role] }, draft.id)

    // Act
    await sendIdCheck(personNamed(added, 'Daniel').id, draft.id)
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))
    const verified = await apiClient.get(endpoints.application, undefined, { id: draft.id })

    // Assert
    expect(peopleStatus(verified)).toBe('Complete')
  })

  it('is checked again when the entity type changes: a sole trader needs a proprietor, not a director', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const seeded = await getMu()
    await sendIdCheck(personNamed(seeded, 'Amara').id)
    await sendIdCheck(personNamed(seeded, 'Ben').id)
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))
    const complete = await getMu()

    // Act
    const soleTrader = await saveEntityType(MU, { business: 'Sole trader' })

    // Assert
    expect(peopleStatus(complete)).toBe('Complete')
    expect(peopleStatus(soleTrader)).toBe('In progress')
  })

  it('is not started with nobody added', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const draft = await apiClient.send(endpoints.startApplication, undefined)

    // Act
    const added = await addPerson(DANIEL, draft.id)

    // Assert
    expect(peopleStatus(draft)).toBe('Not started')
    expect(peopleStatus(added)).toBe('In progress')
  })
})
