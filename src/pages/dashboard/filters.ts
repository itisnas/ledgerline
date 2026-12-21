import type { Entity, EntityStatus } from '@/api/contract'

export type EntityFilter = 'live' | 'in-progress' | 'in-review' | 'action-required'

const STATUSES: Record<EntityFilter, EntityStatus[]> = {
  live: ['Active'],
  'in-progress': ['Draft', 'In review', 'More information needed'],
  'in-review': ['In review'],
  'action-required': ['More information needed'],
}

export function matches(entity: Entity, filter: EntityFilter) {
  return STATUSES[filter].includes(entity.status)
}
