import { read, type StoredEntity } from './db'

/** The entities this user can see, in the dashboard's order. */
export function entitiesOf(userId: string): StoredEntity[] {
  return read().entities.filter((entity) => entity.userId === userId)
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

/** A live entity's accounts, in the order they opened. */
export const accountsOf = (entityId: string) => read().accounts.filter((account) => account.entityId === entityId)

/** An entity the database names, e.g. from an activity event. One it doesn't have is a bug, so it throws. */
export function entityById(entityId: string) {
  const entity = read().entities.find((candidate) => candidate.id === entityId)
  if (!entity) throw new Error(`No entity ${entityId}`)

  return entity
}
