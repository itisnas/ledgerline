import { z } from 'zod'
import type { Entity, EntityStatus } from '@/contract'

export const EntityFilter = z.enum(['live', 'in-progress', 'in-review', 'action-required'])
export type EntityFilter = z.infer<typeof EntityFilter>

/** The stat cards each status counts towards; keyed by status, so a new one can't be left out. */
const FILTERS_OF: Record<EntityStatus, EntityFilter[]> = {
  active: ['live'],
  draft: ['in-progress'],
  submitted: ['in-progress', 'in-review'],
  in_review: ['in-progress', 'in-review'],
  more_information_needed: ['in-progress', 'action-required'],
  approved: [],
  inactive: [],
  rejected: [],
}

export function matches(entity: Entity, filter: EntityFilter) {
  return FILTERS_OF[entity.status].includes(filter)
}
