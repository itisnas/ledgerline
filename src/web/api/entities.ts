import { queryOptions, useQueryClient } from '@tanstack/react-query'
import { linkOptions } from '@tanstack/react-router'
import { apiClient } from './client'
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

export const entityKeys = {
  all: ['entities'],
  /** Across every entity. Under `all`, as an approved request becomes one of them. */
  subAccountRequests: ['entities', 'sub-account-requests'],
  summary: (id: string) => ['entities', id, 'summary'],
  preview: (id: string) => ['entities', id, 'preview'],
  accounts: (id: string) => ['entities', id, 'accounts'],
  payments: (id: string) => ['entities', id, 'payments'],
  trades: (id: string) => ['entities', id, 'trades'],
  subAccounts: (id: string) => ['entities', id, 'sub-accounts'],
  ibanRequests: (id: string) => ['entities', id, 'iban-requests'],
  transactions: (id: string) => ['entities', id, 'transactions'],
}

export function entitiesQuery() {
  return queryOptions({
    queryKey: entityKeys.all,
    queryFn: ({ signal }) => apiClient.get(endpoints.entities, signal),
  })
}

/** The sub-accounts asked for under any of the user's entities and still with compliance. */
export function subAccountRequestsQuery() {
  return queryOptions({
    queryKey: entityKeys.subAccountRequests,
    queryFn: ({ signal }) => apiClient.get(endpoints.subAccountRequests, signal),
  })
}

/**
 * The counts that decide an entity's banners and badges (spec: critical data): awaited by its pages' loader, so they're
 * right in the first frame.
 */
export function summaryQuery(id: string) {
  return queryOptions({
    queryKey: entityKeys.summary(id),
    queryFn: ({ signal }) => apiClient.get(endpoints.entitySummary, signal, { id }),
  })
}

export function entityAccountsQuery(id: string) {
  return queryOptions({
    queryKey: entityKeys.accounts(id),
    queryFn: ({ signal }) => apiClient.get(endpoints.entityAccounts, signal, { id }),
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
