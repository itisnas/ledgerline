import type { Entity, EntityStatus } from '@/contract'
import { childrenOf } from '@/web/api/entities'

export type Group = 'Live' | 'In onboarding' | 'Inactive'

export const GROUPS: Group[] = ['Live', 'In onboarding', 'Inactive']

export const GROUP_OF: Record<EntityStatus, Group> = {
  Active: 'Live',
  Draft: 'In onboarding',
  Submitted: 'In onboarding',
  'In review': 'In onboarding',
  'More information needed': 'In onboarding',
  Approved: 'In onboarding',
  Inactive: 'Inactive',
  Rejected: 'Inactive',
}

/**
 * Rows go in this order, as on the board: closed entities before rejected applications. Keyed by status, so a new one
 * can't be left out.
 */
const STATUS_ORDER: Record<EntityStatus, number> = {
  Active: 0,
  Approved: 1,
  'In review': 2,
  Submitted: 3,
  'More information needed': 4,
  Draft: 5,
  Inactive: 6,
  Rejected: 7,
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
