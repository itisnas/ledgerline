import { roleIn } from '@/domain/demo/demo-controls'
import type { Account, SubAccountRequest, Transaction, VirtualIbanRequest } from '@/contract'
import { inReview } from '@/domain/banking/requests'
import { read, write, type StoredEntity } from './db'

/** The entities this user can see, in the dashboard's order, each with the role Demo controls chose. */
export function entitiesOf(userId: string): StoredEntity[] {
  const { entities, demo } = read()

  return entities
    .filter((entity) => entity.userId === userId)
    .map((entity) => ({ ...entity, role: roleIn(entity, demo) }))
}

/** A live entity's payments, the last updated first. */
export const paymentsOf = (entityId: string) =>
  read()
    .payments.filter((payment) => payment.entityId === entityId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

/** A live entity's trades, the last booked first. */
export const tradesOf = (entityId: string) =>
  read()
    .trades.filter((trade) => trade.entityId === entityId)
    .sort((a, b) => b.bookedAt.localeCompare(a.bookedAt))

/** The sub-accounts a parent entity holds money for, in the order they opened. */
export const childrenOf = (parentId: string) => read().entities.filter((entity) => entity.parentId === parentId)

/** A live entity's ledger, the latest first. */
export const transactionsOf = (entityId: string) =>
  read()
    .transactions.filter((transaction) => transaction.entityId === entityId)
    .sort((a, b) => b.at.localeCompare(a.at))

/** A live entity's accounts, in the order they opened. */
export const accountsOf = (entityId: string) => read().accounts.filter((account) => account.entityId === entityId)

/** One of the user's accounts with the entity that holds it; undefined for one that isn't theirs. */
export const accountHeldBy = (userId: string, accountId: string) =>
  entitiesOf(userId)
    .flatMap((entity) => accountsOf(entity.id).map((account) => ({ entity, account })))
    .find(({ account }) => account.id === accountId)

/** An entity the database names, e.g. from an activity event. One it doesn't have is a bug, so it throws. */
export function entityById(entityId: string) {
  const entity = read().entities.find((candidate) => candidate.id === entityId)
  if (!entity) throw new Error(`No entity ${entityId}`)

  return entity
}

/** An entity's virtual IBAN requests still with compliance, in the order they were made. */
export const pendingIbanRequestsOf = (entityId: string) =>
  read().virtualIbanRequests.filter((request) => request.entityId === entityId && inReview(request))

export function storeIbanRequest(request: VirtualIbanRequest) {
  write((db) => {
    db.virtualIbanRequests.push(request)
  })
}

/** The sub-accounts asked for under any of the user's entities, still with compliance, in the order they were made. */
export function pendingSubAccountRequestsOf(userId: string) {
  const parents = new Set(entitiesOf(userId).map((entity) => entity.id))

  return read().subAccountRequests.filter((request) => parents.has(request.entityId) && inReview(request))
}

export function storeSubAccountRequest(request: SubAccountRequest) {
  write((db) => {
    db.subAccountRequests.push(request)
  })
}

/** Saves the accounts money moved in and its ledger lines in one write, so a balance never disagrees with its ledger. */
export function storeMovement(moved: Account[], lines: Transaction[]) {
  write((db) => {
    db.accounts = db.accounts.map((account) => moved.find(({ id }) => id === account.id) ?? account)
    db.transactions.push(...lines)
  })
}
