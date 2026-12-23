import { endpoints, type Entity } from '@/contract'
import { progressOf } from '@/domain/onboarding/applications'
import { latency, route } from '../http'
import { applicationsOf, settle } from '../store/applications'
import type { StoredApplication, StoredEntity } from '../store/db'
import { accountsOf, entitiesOf } from '../store/entities'
import { currentUser } from '../store/users'
import { signedOut } from '../guards'
import { problem } from '../responses'

/** An entity's onboarding progress comes from its application, so the two never disagree. */
function toEntity({ userId: _owner, ...entity }: StoredEntity, applications: StoredApplication[]): Entity {
  return { ...entity, ...progressOf(applications.find((application) => application.id === entity.id)) }
}

export const entityHandlers = [
  route(endpoints.entities, async () => {
    await latency()

    const user = currentUser()
    if (!user) return signedOut()

    const applications = applicationsOf(user.id)

    return entitiesOf(user.id).map((entity) => toEntity(entity, applications))
  }),

  route(endpoints.entityAccounts, async ({ id }) => {
    await latency()

    const user = currentUser()
    if (!user) return signedOut()

    settle()
    if (!entitiesOf(user.id).some((entity) => entity.id === id)) return problem(404, 'No such entity')

    return accountsOf(id)
  }),
]
