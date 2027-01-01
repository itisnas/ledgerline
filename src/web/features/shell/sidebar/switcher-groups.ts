import type { Entity, EntityStatus } from '@/contract'
import { childrenOf } from '@/web/api/entities'

export type Group = 'Live' | 'In onboarding' | 'Inactive'

export const GROUPS: Group[] = ['Live', 'In onboarding', 'Inactive']

export const GROUP_OF: Record<EntityStatus, Group> = {
  active: 'Live',
  draft: 'In onboarding',
  submitted: 'In onboarding',
  in_review: 'In onboarding',
  more_information_needed: 'In onboarding',
  approved: 'In onboarding',
  inactive: 'Inactive',
  rejected: 'Inactive',
}

/**
 * Rows go in this order, as on the board: closed entities before rejected applications. Keyed by status, so a new one
 * can't be left out.
 */
const STATUS_ORDER: Record<EntityStatus, number> = {
  active: 0,
  approved: 1,
  in_review: 2,
  submitted: 3,
  more_information_needed: 4,
  draft: 5,
  inactive: 6,
  rejected: 7,
}

export const byStatus = (a: Entity, b: Entity) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]

/** Each parent followed by its sub-accounts, so they can be indented under it. */
export function childrenUnderParents(entities: Entity[]) {
  const parents = entities.filter((entity) => !entity.parentId)

  return parents.flatMap((parent) => [parent, ...childrenOf(entities, parent.id)])
}

export function resultLine(count: number, query: string) {
  if (count === 0) return `No entities match “${query}”`

  return count === 1 ? '1 entity' : `${count} entities`
}
