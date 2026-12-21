import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import type { Entity } from './types'

/** Live entities bank with us, active or not; the rest are applications. */
export const isLive = (entity: Entity) => entity.status === 'Active' || entity.status === 'Inactive'

export function entitiesQuery() {
  return queryOptions({
    queryKey: ['entities'],
    queryFn: ({ signal }) => apiClient.get<Entity[]>('/entities', signal),
  })
}
