import type { Application, ApplicationStatus, SectionName, SectionStatus } from '@/api/contract'
import { peopleStatus } from '@/api/people'
import { read, write, type StoredEntity } from '../db'
import { problem } from '../responses'
import type { StoredApplication, StoredPerson } from '../seed-applications'
import { currentUser, signedOut } from './session'

/** The application as the API answers with it: without who owns it, or when a pending ID check will end. */
export function published({ userId: _owner, ...application }: StoredApplication): Application {
  // The intersection types people as both shapes; naming the stored one lets pendingCheck be taken off.
  const people: StoredPerson[] = application.people
  return { ...application, people: people.map(({ pendingCheck: _pending, ...person }) => person) }
}

export function setStatus(application: StoredApplication, name: SectionName, status: SectionStatus) {
  application.sections = application.sections.map((section) => (section.name === name ? { ...section, status } : section))
}

/** The person, with their ID check finished if its time has come. */
function settled(person: StoredPerson, now: number): StoredPerson {
  const { pendingCheck, ...rest } = person
  if (!pendingCheck || pendingCheck.endsAt > now) return person
  const finished = { ...rest, idCheck: pendingCheck.outcome, idCheckChangedAt: new Date(pendingCheck.endsAt).toISOString() }
  return pendingCheck.outcome === 'Failed' ? { ...finished, idCheckProblem: 'Photo didn’t match the ID' } : finished
}

const isDue = (now: number) => (person: StoredPerson) => person.pendingCheck !== undefined && person.pendingCheck.endsAt <= now

/** ID checks finish on the backend's clock: whenever applications are read, any whose time has come are stored as finished. */
function settleIdChecks(now = Date.now()) {
  if (!read().applications.some((application) => application.people.some(isDue(now)))) return
  write((db) => {
    for (const application of db.applications.filter((candidate) => candidate.people.some(isDue(now)))) {
      application.people = application.people.map((person) => settled(person, now))
      setStatus(application, 'People', peopleStatus(application.people))
    }
  })
}

export function applicationsOf(userId: string) {
  settleIdChecks()
  return read().applications.filter((application) => application.userId === userId)
}

/** The client can change its answers until it submits, and again when compliance sends something back. */
const EDITABLE: ApplicationStatus[] = ['Draft', 'More information needed']

/** The signed-in user's application, if they may change it now; otherwise the response that says why not. */
export function editableApplication(id: string): StoredApplication | Response {
  const user = currentUser()
  if (!user) return signedOut()
  const application = applicationsOf(user.id).find((candidate) => candidate.id === id)
  if (!application) return problem(404, 'No such application')
  if (!EDITABLE.includes(application.status)) return problem(409, 'This application can’t be changed now')
  return application
}

/** Changes an application and its entity together, marks it saved now, and answers with it as stored. */
export function saveSection(id: string, change: (application: StoredApplication, entity: StoredEntity) => void) {
  write((db) => {
    const application = db.applications.find((candidate) => candidate.id === id)
    const entity = db.entities.find((candidate) => candidate.id === id)
    if (!application || !entity) throw new Error(`Application ${id} has no entity`)
    change(application, entity)
    application.savedAt = entity.updatedAt = new Date().toISOString()
  })
  const saved = read().applications.find((candidate) => candidate.id === id)
  if (!saved) throw new Error(`Application ${id} vanished while saving`)
  return published(saved)
}
