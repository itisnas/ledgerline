import { queryOptions, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { linkOptions } from '@tanstack/react-router'
import { apiClient } from './client'
import { isTransactionsKey, queryKeys } from './query-keys'
import { isApplication, isEditable, isInPreview, sectionsPercent } from '@/domain/onboarding/applications'
import { endpoints, type Entity } from '@/contract'

/** An application opens its overview; any other entity opens its dashboard. */
export function entityLink(entity: Entity) {
  if (isApplication(entity)) return linkOptions({ to: '/onboarding/$appId', params: { appId: entity.id } })

  return linkOptions({ to: '/entities/$entityId', params: { entityId: entity.id } })
}

/** Where an entity's banking opens: its dashboard, as a preview while it's in onboarding, if it has one. */
export function bankingLink(entity: Entity) {
  if (isInPreview(entity)) return linkOptions({ to: '/entities/$entityId', params: { entityId: entity.id } })

  return entityLink(entity)
}

/** What a preview's link to its application says: there's more to do, or only news to look for. */
export const previewAction = (entity: Entity) =>
  isEditable(entity) ? 'Continue application' : 'View application status'

/** How far through onboarding an application is, as a whole percentage of its sections. */
export function onboardingPercent(entity: Entity) {
  if (entity.sectionsComplete === undefined) throw new Error(`${entity.name} is in onboarding but has no section count`)

  return sectionsPercent(entity.sectionsComplete)
}

/** What waits for the user's approval in a live entity; the API always says, so a missing count is a bug. */
export function awaitingOf(entity: Entity) {
  if (!entity.awaitingApproval) throw new Error(`${entity.name} is live but has no approvals count`)

  return entity.awaitingApproval
}

/** The sub-accounts a parent holds money for, in the list's order. */
export const childrenOf = (entities: Entity[], parentId: string) =>
  entities.filter((entity) => entity.parentId === parentId)

/** The entity a sub-account sits under; none for a top-level entity. */
export const parentOf = (entities: Entity[], { parentId }: Entity) => entities.find((entity) => entity.id === parentId)

/**
 * Drops what's cached for each application that `latest` says has gone live. Its preview may have loaded its banking
 * while it had none. Dropped, not refetched, as a loader takes any cached summary, however old.
 */
function dropPreviewBanking(queryClient: QueryClient, latest: Entity[]) {
  const known = queryClient.getQueryData<Entity[]>(queryKeys.entities.all) ?? []
  const wasApplication = (id: string) => known.some((entity) => entity.id === id && isApplication(entity))
  const wentLive = latest.filter((entity) => !isApplication(entity) && wasApplication(entity.id))

  for (const { id } of wentLive) queryClient.removeQueries({ queryKey: queryKeys.entity(id).all })
}

/**
 * For when money has moved: refetches every balance, ledger and count, and what adds them up. The lists of transactions
 * no page is showing are dropped first, or the next page to open would show the ledger from before.
 */
export function refetchMoney(queryClient: QueryClient) {
  queryClient.removeQueries({
    queryKey: queryKeys.entities.all,
    type: 'inactive',
    predicate: ({ queryKey }) => isTransactionsKey(queryKey),
  })

  return queryClient.invalidateQueries({ queryKey: queryKeys.entities.all })
}

export function entitiesQuery() {
  return queryOptions({
    queryKey: queryKeys.entities.all,
    queryFn: async ({ client }) => {
      const entities = await apiClient.get(endpoints.entities)
      dropPreviewBanking(client, entities)

      return entities
    },
  })
}

/** The sub-accounts asked for under any of the user's entities and not opened: with compliance, or rejected. */
export function subAccountRequestsQuery() {
  return queryOptions({
    queryKey: queryKeys.entities.subAccountRequests,
    queryFn: () => apiClient.get(endpoints.subAccountRequests),
  })
}

/**
 * The counts that decide an entity's banners and badges (spec: critical data): awaited by its pages' loader, so they're
 * right in the first frame.
 */
export function summaryQuery(id: string) {
  return queryOptions({
    queryKey: queryKeys.entity(id).summary,
    queryFn: () => apiClient.get(endpoints.entitySummary, undefined, { id }),
  })
}

export function entityAccountsQuery(id: string) {
  return queryOptions({
    queryKey: queryKeys.entity(id).accounts,
    queryFn: () => apiClient.get(endpoints.entityAccounts, undefined, { id }),
  })
}

/** An entity's summary, if already known; read, never watched. */
export function useCachedSummary(id: string) {
  return useQueryClient().getQueryData(summaryQuery(id).queryKey)
}

/** The signed-in user's entities, if already known; read, never watched. */
export function useCachedEntities() {
  return useQueryClient().getQueryData(entitiesQuery().queryKey)
}
