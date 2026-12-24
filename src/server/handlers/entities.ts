import { endpoints, type Entity } from '@/contract'
import { awaitingApproval } from '@/domain/banking/approvals'
import { progressOf } from '@/domain/onboarding/applications'
import { latency, route } from '../http'
import { applicationsOf, settle } from '../store/applications'
import type { StoredApplication, StoredEntity } from '../store/db'
import { accountsOf, entitiesOf, paymentsOf, tradesOf } from '../store/entities'
import { currentUser } from '../store/users'
import { signedOut } from '../guards'
import { problem } from '../responses'

/** An entity's onboarding progress comes from its application, so the two never disagree. */
function toEntity({ userId: _owner, ...entity }: StoredEntity, applications: StoredApplication[]): Entity {
  return { ...entity, ...progressOf(applications.find((application) => application.id === entity.id)) }
}

/** Runs `then` on one of the signed-in user's entities: 401 when signed out, 404 for one that isn't theirs. */
function withEntity<Result>(id: string, then: (entity: StoredEntity) => Result) {
  const user = currentUser()
  if (!user) return signedOut()

  settle()
  const entity = entitiesOf(user.id).find((candidate) => candidate.id === id)
  if (!entity) return problem(404, 'No such entity')

  return then(entity)
}

export const entityHandlers = [
  route(endpoints.entities, async () => {
    await latency()

    const user = currentUser()
    if (!user) return signedOut()

    const applications = applicationsOf(user.id)

    return entitiesOf(user.id).map((entity) => toEntity(entity, applications))
  }),

  route(endpoints.entitySummary, async ({ id }) => {
    await latency('critical')

    return withEntity(id, (entity) => ({
      accounts: accountsOf(id).length,
      awaitingApproval: awaitingApproval(paymentsOf(id), entity.role),
    }))
  }),

  route(endpoints.entityAccounts, async ({ id }) => {
    await latency('accounts')

    return withEntity(id, () => accountsOf(id))
  }),

  route(endpoints.entityPayments, async ({ id }) => {
    await latency('payments')

    return withEntity(id, () => paymentsOf(id))
  }),

  route(endpoints.entityTrades, async ({ id }) => {
    await latency('trades')

    return withEntity(id, () => tradesOf(id))
  }),
]
