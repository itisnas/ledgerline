import { ENTITY_STATUS, ApplicationSummary, type Application } from '@/contract'
import { defaultAccounts, liveEntity } from '@/domain/account/going-live'
import { isLive } from '@/domain/compliance/approval'
import { activityLine, wentLive } from '@/domain/onboarding/activity'
import { isCheckDue, settleIdCheck } from '@/domain/onboarding/id-checks'
import { draftEntity, newDraft, referenceFor } from '@/domain/onboarding/applications'
import { matchingEntity, withIdentity, withPeople } from '@/domain/onboarding/application-saves'
import { withNewVersions } from '@/domain/onboarding/versions'
import { isIdentityDue, settledIdentity, withYourCheck } from '@/domain/onboarding/identity'
import { addActivity } from './activity'
import { openedSinceSeed, read, write, type StoredApplication } from './db'
import { shortId } from './short-ids'

/**
 * The application as the API answers with it: without who owns it, or when a pending check will end. Your card in
 * People shows your own check.
 */
export function published({ userId: _owner, ...application }: StoredApplication): Application {
  const { pendingCheck: _pending, ...identity } = application.identity
  const shownPeople = application.people.map(({ pendingCheck: _personPending, ...person }) => person)

  return { ...application, identity, people: withYourCheck(shownPeople, identity) }
}

/** The application as a list answers with it. The contract's schema drops everything a summary doesn't name. */
export const summaryOf = (application: StoredApplication) =>
  ApplicationSummary.parse({ ...published(application), identityCheck: application.identity.check })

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

const hasAccounts = (id: string) => read().accounts.some((account) => account.entityId === id)

/** A live application whose entity hasn't caught up: still Approved. */
function isOpening(application: StoredApplication, now: number) {
  const entity = read().entities.find((candidate) => candidate.id === application.id)
  if (!entity || !isLive(application, now)) return false

  return entity.status === ENTITY_STATUS.approved
}

/**
 * An approved application goes live on the backend's clock too: its entity turns Active, with its accounts. Each
 * entity opens its three once, however often this runs.
 */
function openDueAccounts() {
  const now = Date.now()
  const opening = read().applications.filter((application) => isOpening(application, now))
  if (!opening.length) return

  const needingAccounts = opening.filter((application) => !hasAccounts(application.id))

  write((db) => {
    for (const { id, entityName, liveAt } of opening) {
      if (!liveAt) throw new Error(`${id} went live with no time to go live`)

      db.entities = db.entities.map((entity) =>
        entity.id === id && entity.status === ENTITY_STATUS.approved ? liveEntity(entity, liveAt) : entity,
      )
      addActivity(db, id, wentLive(entityName), liveAt)
    }

    for (const { id, entityName } of needingAccounts) {
      db.accounts.push(...defaultAccounts({ id, name: entityName }, openedSinceSeed(db), () => shortId('acc')))
    }
  })
}

/** What the backend's clock has brought about since the last read. */
export function settle() {
  settleIdChecks()
  openDueAccounts()
}

/** Every client's applications: compliance sees them all. */
export function allApplications() {
  settle()

  return read().applications
}

export function applicationsOf(userId: string) {
  settle()

  return read().applications.filter((application) => application.userId === userId)
}

/**
 * Stores the application as `change` makes it, with its entity matching it and its client's activity saying what
 * happened. Answers with it as the API shows it.
 */
export function storeApplication(id: string, change: (application: StoredApplication) => StoredApplication) {
  write((db) => {
    const index = db.applications.findIndex((candidate) => candidate.id === id)
    if (index < 0) throw new Error(`No application ${id}`)

    const before = db.applications[index]
    const changed = change(before)
    db.applications[index] = changed

    // The demo's other clients have no entities: nobody signs in as them, so no dashboard shows one.
    const entityIndex = db.entities.findIndex((candidate) => candidate.id === id)
    if (entityIndex < 0) return

    const at = new Date().toISOString()
    db.entities[entityIndex] = { ...matchingEntity(db.entities[entityIndex], changed), updatedAt: at }

    const line = activityLine(before, changed)
    if (line) addActivity(db, id, line, at)
  })

  const stored = read().applications.find((candidate) => candidate.id === id)
  if (!stored) throw new Error(`Application ${id} vanished while saving`)

  return published(stored)
}

/** The client's change, stored as `storeApplication` does, and marked saved now. Only a client's has an entity. */
export function saveSection(id: string, change: (application: StoredApplication) => StoredApplication) {
  if (!read().entities.some((entity) => entity.id === id)) throw new Error(`Application ${id} has no entity`)

  return storeApplication(id, (application) => ({
    ...withNewVersions(application, change(application)),
    savedAt: new Date().toISOString(),
  }))
}

/** A new Draft for a new entity of this user's, sharing one id, stored together. */
export function startDraft(userId: string, name: string): StoredApplication {
  const id = shortId('ent')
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
