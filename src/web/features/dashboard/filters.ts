import { z } from 'zod'
import type { Entity, EntityStatus } from '@/contract'

export const EntityFilter = z.enum(['live', 'in-progress', 'in-review', 'action-required'])
export type EntityFilter = z.infer<typeof EntityFilter>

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
