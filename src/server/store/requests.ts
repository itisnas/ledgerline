import { REQUEST_KIND, REQUEST_STATUS, type QueuedRequest } from '@/contract'
import { beneficiaryFor, newAccount } from '@/domain/account/going-live'
import { decisionLine, type Decision } from '@/domain/banking/requests'
import { MAIN_ACCOUNT, subAccountFrom } from '@/domain/banking/sub-accounts'
import { addActivity } from './activity'
import { openedSinceSeed, read, write, type Db } from './db'
import { entityById } from './entities'
import { shortId } from './short-ids'

/** Every request of every live entity, decided ones too, newest first. */
export function allRequests(): QueuedRequest[] {
  const { subAccountRequests, virtualIbanRequests } = read()
  const entityName = (entityId: string) => entityById(entityId).name

  const requests: QueuedRequest[] = [
    ...subAccountRequests.map((request) => ({
      ...request,
      kind: REQUEST_KIND.sub_account,
      entityName: entityName(request.entityId),
    })),
    ...virtualIbanRequests.map((request) => ({
      ...request,
      kind: REQUEST_KIND.virtual_iban,
      entityName: entityName(request.entityId),
    })),
  ]

  return requests.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
}

/** The name payers already send to for this entity. A live one always has an account, so none is a bug. */
function beneficiaryOf(db: Db, entityId: string) {
  const account = db.accounts.find((candidate) => candidate.entityId === entityId)
  if (!account) throw new Error(`${entityId} is live with no account`)

  return account.beneficiary
}

/** Opens what was asked for: a sub-account with its one account, or another account for the entity. */
function open(db: Db, request: QueuedRequest, at: string) {
  const { entityId, name, currency } = request
  const id = shortId('acc')

  if (request.kind === REQUEST_KIND.virtual_iban) {
    const beneficiary = beneficiaryOf(db, entityId)
    db.accounts.push(newAccount({ id, entityId, name, beneficiary, currency }, openedSinceSeed(db)))

    return
  }

  const { userId, approvalLimit } = entityById(entityId)
  const child = subAccountFrom(request, shortId('ent'), at)
  const main = { id, entityId: child.id, name: MAIN_ACCOUNT, beneficiary: beneficiaryFor(name), currency }
  db.entities.push({ ...child, userId, approvalLimit })
  db.accounts.push(newAccount(main, openedSinceSeed(db)))
}

/** Saves the decision, what it opens and the client's line about it in one write, so none is ever without the others. */
export function storeRequestDecision(request: QueuedRequest, decision: Decision, at: string): QueuedRequest {
  write((db) => {
    const stored = [...db.subAccountRequests, ...db.virtualIbanRequests].find(({ id }) => id === request.id)
    if (!stored) throw new Error(`No request ${request.id}`)

    if (decision.status === REQUEST_STATUS.active) open(db, request, at)
    Object.assign(stored, decision)
    addActivity(db, request.entityId, decisionLine(request, decision), at)
  })

  return { ...request, ...decision }
}
