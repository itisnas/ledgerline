import type { Application } from '@/contract'
import { isCheckDue, settleIdCheck, type TrackedPerson } from '@/domain/id-checks'
import { draftEntity, newDraft, referenceFor } from '@/domain/applications'
import { matchingEntity, withPeople } from '@/domain/application-saves'
import { read, write, type StoredApplication } from './db'

/** The application as the API answers with it: without who owns it, or when a pending ID check will end. */
export function published({ userId: _owner, ...application }: StoredApplication): Application {
  // The intersection types people as both shapes; naming the stored one lets pendingCheck be taken off.
  const people: TrackedPerson[] = application.people

  return { ...application, people: people.map(({ pendingCheck: _pending, ...person }) => person) }
}

const hasCheckDue = (application: StoredApplication, now: number) => application.people.some((person) => isCheckDue(person, now))

/** The application with every check whose time has come finished, and the People status that follows. */
function settled(application: StoredApplication, now: number) {
  if (!hasCheckDue(application, now)) return application

  return withPeople(application, application.people.map((person) => settleIdCheck(person, now)))
}

/** ID checks finish on the backend's clock: whenever applications are read, any whose time has come are stored as finished. */
function settleIdChecks() {
  const now = Date.now()
  if (!read().applications.some((application) => hasCheckDue(application, now))) return

  write((db) => {
    db.applications = db.applications.map((application) => settled(application, now))
  })
}

export function applicationsOf(userId: string) {
  settleIdChecks()

  return read().applications.filter((application) => application.userId === userId)
}

/** Stores the application as `change` makes it, marked saved now, with its entity matching it. Answers with it as the API shows it. */
export function saveSection(id: string, change: (application: StoredApplication) => StoredApplication) {
  write((db) => {
    const index = db.applications.findIndex((candidate) => candidate.id === id)
    const entityIndex = db.entities.findIndex((candidate) => candidate.id === id)
    if (index < 0 || entityIndex < 0) throw new Error(`Application ${id} has no entity`)

    const savedAt = new Date().toISOString()
    const changed = { ...change(db.applications[index]), savedAt }

    db.applications[index] = changed
    db.entities[entityIndex] = { ...matchingEntity(db.entities[entityIndex], changed), updatedAt: savedAt }
  })

  const saved = read().applications.find((candidate) => candidate.id === id)
  if (!saved) throw new Error(`Application ${id} vanished while saving`)

  return published(saved)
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
