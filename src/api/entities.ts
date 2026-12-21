import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import { endpoints, type Entity } from './contract'

/** Not yet banking with us: Draft, In review, More information needed or Rejected. Inactive entities still have their history. */
export const isApplication = (entity: Entity) => entity.status !== 'Active' && entity.status !== 'Inactive'

export function entitiesQuery() {
  return queryOptions({
    queryKey: ['entities'],
    queryFn: ({ signal }) => apiClient.get(endpoints.entities, signal),
  })
}
