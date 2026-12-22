import { isOpen, sectionsComplete } from '@/api/applications'
import { endpoints, type Entity, type Me } from '@/api/contract'
import { read, type StoredEntity } from '../db'
import { latency, route } from '../http'
import type { StoredApplication } from '../seed-applications'
import { applicationsOf } from './application-store'
import { currentUser, signedOut } from './session'

/** An entity's onboarding progress comes from its application, so the two never disagree. */
type Progress = { sectionsComplete?: number; openRequests?: number }

function progressOf(application: StoredApplication | undefined): Progress {
  if (!application || !isOpen(application)) return {}
  const complete = sectionsComplete(application)
  if (application.status !== 'More information needed') return { sectionsComplete: complete }
  return { sectionsComplete: complete, openRequests: application.requests.length }
}

function toEntity({ userId: _owner, ...entity }: StoredEntity, applications: StoredApplication[]): Entity {
  return { ...entity, ...progressOf(applications.find((application) => application.id === entity.id)) }
}

/** The entities this user can see, in the dashboard's order. */
export function entitiesOf(user: Me) {
  return read().entities.filter((entity) => entity.userId === user.id)
}

export const entityHandlers = [
  route(endpoints.entities, async () => {
    await latency()
    const user = currentUser()
    if (!user) return signedOut()
    const applications = applicationsOf(user.id)
    return entitiesOf(user).map((entity) => toEntity(entity, applications))
  }),
]
