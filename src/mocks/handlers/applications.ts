import { endpoints, type Application } from '@/api/contract'
import { read, write, type StoredEntity } from '../db'
import { latency, route } from '../http'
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

  route(endpoints.startApplication, async () => {
    await latency()
    const user = currentUser()
    if (!user) return signedOut()
    return withoutOwner(startDraft(user.id, 'New entity'))
  }),
]
