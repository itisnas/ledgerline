import type { Application } from '@/contract'
import { isCheckDue, settleIdCheck, type TrackedPerson } from '@/domain/onboarding/id-checks'
import { draftEntity, newDraft, referenceFor } from '@/domain/onboarding/applications'
import { matchingEntity, withIdentity, withPeople } from '@/domain/onboarding/application-saves'
import { isIdentityDue, settledIdentity, withYourCheck, type TrackedIdentity } from '@/domain/onboarding/identity'
import { read, write, type StoredApplication } from './db'

/**
 * The application as the API answers with it: without who owns it, or when a pending check will end. Your card in
 * People shows your own check.
 */
export function published({ userId: _owner, ...application }: StoredApplication): Application {
  // The intersection types people and identity as both shapes; naming the stored ones lets pendingCheck be taken off.
  const people: TrackedPerson[] = application.people
  const { pendingCheck: _pending, ...identity }: TrackedIdentity = application.identity

  const shownPeople = people.map(({ pendingCheck: _personPending, ...person }) => person)

  return { ...application, identity, people: withYourCheck(shownPeople, identity) }
}

const hasCheckDue = (application: StoredApplication, now: number) =>
  application.people.some((person) => isCheckDue(person, now)) || isIdentityDue(application.identity, now)

/** The application with every check whose time has come finished, and the section statuses that follow. */
function settled(application: StoredApplication, now: number) {
  if (!hasCheckDue(application, now)) return application

  const withPeopleSettled = withPeople(
    application,
    application.people.map((person) => settleIdCheck(person, now)),
  )

  return withIdentity(withPeopleSettled, settledIdentity(application.identity, now))
}

/**
 * ID checks finish on the backend's clock: whenever applications are read, any whose time has come are stored as
 * finished.
 */
function settleIdChecks() {
  const now = Date.now()
  if (!read().applications.some((application) => hasCheckDue(application, now))) return

  write((db) => {
    db.applications = db.applications.map((application) => settled(application, now))
  })
}

/** Every client's applications: compliance sees them all. */
export function allApplications() {
  settleIdChecks()

  return read().applications
}

export function applicationsOf(userId: string) {
  settleIdChecks()

  return read().applications.filter((application) => application.userId === userId)
}

/** Stores the application as `change` makes it, with its entity matching it. Answers with it as the API shows it. */
export function storeApplication(id: string, change: (application: StoredApplication) => StoredApplication) {
  write((db) => {
    const index = db.applications.findIndex((candidate) => candidate.id === id)
    if (index < 0) throw new Error(`No application ${id}`)

    const changed = change(db.applications[index])
    db.applications[index] = changed

    // The demo's other clients have no entities: nobody signs in as them, so no dashboard shows one.
    const entityIndex = db.entities.findIndex((candidate) => candidate.id === id)
    if (entityIndex < 0) return

    db.entities[entityIndex] = {
      ...matchingEntity(db.entities[entityIndex], changed),
      updatedAt: new Date().toISOString(),
    }
  })

  const stored = read().applications.find((candidate) => candidate.id === id)
  if (!stored) throw new Error(`Application ${id} vanished while saving`)

  return published(stored)
}

/** The client's change, stored as `storeApplication` does, and marked saved now. Only a client's has an entity. */
export function saveSection(id: string, change: (application: StoredApplication) => StoredApplication) {
  if (!read().entities.some((entity) => entity.id === id)) throw new Error(`Application ${id} has no entity`)

  return storeApplication(id, (application) => ({ ...change(application), savedAt: new Date().toISOString() }))
}

/** A new Draft for a new entity of this user's, sharing one id, stored together. */
export function startDraft(userId: string, name: string): StoredApplication {
  const id = crypto.randomUUID()
  const startedAt = new Date().toISOString()
  const reference = referenceFor(startedAt, Math.floor(Math.random() * 10000))

  const entity = { ...draftEntity(id, name, startedAt), userId }
  const application = { ...newDraft({ id, reference, entityName: name, startedAt }), userId }

  write((db) => {
    db.entities.push(entity)
    db.applications.push(application)
  })

  return application
}
