import { queryOptions, useQueryClient } from '@tanstack/react-query'
import { linkOptions } from '@tanstack/react-router'
import { apiClient } from './client'
import { sectionsPercent } from '@/domain/onboarding/applications'
import { endpoints, type Entity } from '@/contract'

/**
 * Not yet banking with us: Draft, Submitted, In review, More information needed or Rejected. Inactive entities still
 * have their history.
 */
export const isApplication = (entity: Entity) => entity.status !== 'Active' && entity.status !== 'Inactive'

/** An application opens its overview; any other entity opens its dashboard. */
export function entityLink(entity: Entity) {
  if (isApplication(entity)) return linkOptions({ to: '/onboarding/$appId', params: { appId: entity.id } })

  return linkOptions({ to: '/e/$entityId', params: { entityId: entity.id } })
}

/** How far through onboarding an application is, as a whole percentage of its sections. */
export function onboardingPercent(entity: Entity) {
  if (entity.sectionsComplete === undefined) throw new Error(`${entity.name} is in onboarding but has no section count`)

  return sectionsPercent(entity.sectionsComplete)
}

export const entityKeys = { all: ['entities'] }

export function entitiesQuery() {
  return queryOptions({
    queryKey: entityKeys.all,
    queryFn: ({ signal }) => apiClient.get(endpoints.entities, signal),
  })
}

/** The signed-in user's entities, if already known; read, never watched. */
export function useCachedEntities() {
  return useQueryClient().getQueryData(entitiesQuery().queryKey)
}
