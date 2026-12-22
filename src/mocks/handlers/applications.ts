import { endpoints, type Application, type ApplicationStatus, type EntityTypeAnswers } from '@/api/contract'
import { applicableAnswers, completeEntityType, completeKind, entityTypeStatus } from '@/api/entity-type'
import { read, write, type StoredEntity } from '../db'
import { latency, route, routeWithBody } from '../http'
import { problem } from '../responses'
import { newApplication, newReference, type StoredApplication } from '../seed-applications'
import { currentUser, signedOut } from './session'

function withoutOwner({ userId: _owner, ...application }: StoredApplication): Application {
  return application
}

export function applicationsOf(userId: string) {
  return read().applications.filter((application) => application.userId === userId)
}

/** A new entity and its Draft application, sharing one id. It has no type until the Entity type section is done. */
export function startDraft(userId: string, name: string) {
  const now = new Date().toISOString()
  const entity: StoredEntity = { id: crypto.randomUUID(), name, status: 'Draft', role: 'Administrator', updatedAt: now, userId }
  const application = newApplication({ id: entity.id, reference: newReference(now), entityName: name, userId, startedAt: now })
  write((db) => {
    db.entities.push(entity)
    db.applications.push(application)
  })
  return application
}

/** The client can change its answers until it submits, and again when compliance sends something back. */
const EDITABLE: ApplicationStatus[] = ['Draft', 'More information needed']

/** Stores the answers that apply, and what follows from them: the section's status, the kind and the entity's type. */
function saveEntityType(application: StoredApplication, answers: EntityTypeAnswers) {
  const now = new Date().toISOString()
  const entityType = applicableAnswers(answers)
  write((db) => {
    const stored = db.applications.find((candidate) => candidate.id === application.id)
    const entity = db.entities.find((candidate) => candidate.id === application.id)
    if (!stored || !entity) throw new Error(`Application ${application.id} has no entity`)
    stored.entityType = entityType
    stored.kind = completeKind(entityType)
    stored.savedAt = now
    stored.sections = stored.sections.map((section) =>
      section.name === 'Entity type' ? { ...section, status: entityTypeStatus(entityType) } : section,
    )
    entity.type = completeEntityType(entityType)
    entity.updatedAt = now
  })
  const saved = read().applications.find((candidate) => candidate.id === application.id)
  if (!saved) throw new Error(`Application ${application.id} vanished while saving`)
  return saved
}

export const applicationHandlers = [
  // The Applications page's critical data, so it answers at critical speed.
  route(endpoints.applications, async () => {
    await latency('critical')
    const user = currentUser()
    if (!user) return signedOut()
    return applicationsOf(user.id).map(withoutOwner)
  }),

  // The application overview's critical data.
  route(endpoints.application, async ({ id }) => {
    await latency('critical')
    const user = currentUser()
    if (!user) return signedOut()
    const application = applicationsOf(user.id).find((candidate) => candidate.id === id)
    // Someone else's application is answered as missing, so ids can't be probed.
    if (!application) return problem(404, 'No such application')
    return withoutOwner(application)
  }),

  routeWithBody(endpoints.saveEntityType, async (answers, { id }) => {
    await latency()
    const user = currentUser()
    if (!user) return signedOut()
    const application = applicationsOf(user.id).find((candidate) => candidate.id === id)
    if (!application) return problem(404, 'No such application')
    if (!EDITABLE.includes(application.status)) return problem(409, 'This application can’t be changed now')
    return withoutOwner(saveEntityType(application, answers))
  }),

  route(endpoints.startApplication, async () => {
    await latency()
    const user = currentUser()
    if (!user) return signedOut()
    return withoutOwner(startDraft(user.id, 'New entity'))
  }),
]
