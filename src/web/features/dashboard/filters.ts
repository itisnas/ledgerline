import type { Entity, EntityStatus } from '@/contract'

export type EntityFilter = 'live' | 'in-progress' | 'in-review' | 'action-required'

/** The stat cards each status counts towards; keyed by status, so a new one can't be left out. */
const FILTERS_OF: Record<EntityStatus, EntityFilter[]> = {
  Active: ['live'],
  Draft: ['in-progress'],
  Submitted: ['in-progress', 'in-review'],
  'In review': ['in-progress', 'in-review'],
  'More information needed': ['in-progress', 'action-required'],
  Approved: [],
  Inactive: [],
  Rejected: [],
}

export function matches(entity: Entity, filter: EntityFilter) {
  return FILTERS_OF[entity.status].includes(filter)
}
