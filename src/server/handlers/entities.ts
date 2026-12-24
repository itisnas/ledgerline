import { endpoints, type Entity, type SubAccount } from '@/contract'
import { awaitingApproval } from '@/domain/banking/approvals'
import { isApplication, progressOf } from '@/domain/onboarding/applications'
import { latency, route } from '../http'
import { applicationsOf, settle } from '../store/applications'
import type { StoredApplication, StoredEntity } from '../store/db'
import { accountsOf, childrenOf, entitiesOf, paymentsOf, tradesOf } from '../store/entities'
import { currentUser } from '../store/users'
import { signedOut } from '../guards'
import { problem } from '../responses'

/**
 * An entity's onboarding progress comes from its application, and what waits for approval from its payments, so
 * neither can disagree with what it counts.
 */
function toEntity({ userId: _owner, ...entity }: StoredEntity, applications: StoredApplication[]): Entity {
  if (isApplication(entity)) {
    return { ...entity, ...progressOf(applications.find((application) => application.id === entity.id)) }
  }

  return { ...entity, awaitingApproval: awaitingApproval(paymentsOf(entity.id), entity.role) }
}

/** A sub-account as its parent lists it: its accounts counted, their balances together. */
function toSubAccount({ id, name, status, purpose }: StoredEntity): SubAccount {
  const accounts = accountsOf(id)
  if (!accounts.length) throw new Error(`Sub-account ${id} has no accounts`)

  return {
    id,
    name,
    status,
    purpose,
    iban: accounts[0].iban,
    accounts: accounts.length,
    balances: accounts.flatMap((account) => account.balances),
  }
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

    return withEntity(id, () => ({ accounts: accountsOf(id).length }))
  }),

  route(endpoints.entityAccounts, async ({ id }) => {
    await latency('accounts')

    return withEntity(id, () => accountsOf(id))
  }),

  route(endpoints.entityPayments, async ({ id }) => {
    await latency('payments')

    return withEntity(id, () => paymentsOf(id))
  }),

  route(endpoints.entitySubAccounts, async ({ id }) => {
    await latency('subAccounts')

    return withEntity(id, () => childrenOf(id).map(toSubAccount))
  }),

  route(endpoints.entityTrades, async ({ id }) => {
    await latency('trades')

    return withEntity(id, () => tradesOf(id))
  }),
]
