import { useSuspenseQuery } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { entitiesQuery, entityAccountsQuery } from '@/web/api/entities'
import { accountOf } from '../api'

export interface AccountProps {
  entityId: string
  accountId: string
}

/** The route's loader has the accounts, so the account is there in the first frame. */
export function useAccount({ entityId, accountId }: AccountProps) {
  const { data: accounts, dataUpdatedAt } = useSuspenseQuery(entityAccountsQuery(entityId))

  return { account: accountOf(accounts, accountId), updatedAt: dataUpdatedAt }
}

/** The open entity's status, for the account's badge: an inactive entity's accounts are inactive too. */
export function useEntityStatus(entityId: string) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const entity = entities.find((candidate) => candidate.id === entityId)
  if (!entity) throw notFound()

  return entity.status
}
