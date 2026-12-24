import type { Entity, Role } from '@/contract'

/** What a role may do in an entity, named as its disabled action says it (spec: roles and permissions). */
export type EntityAction = 'make payments' | 'start trades' | 'request sub-accounts'

const ALLOWED: Record<EntityAction, Role[]> = {
  'make payments': ['Administrator', 'Approver', 'Reviewer'],
  // A Reviewer can still ask for a quote; only booking one needs an Approver (spec: FX).
  'start trades': ['Administrator', 'Approver', 'Reviewer'],
  'request sub-accounts': ['Administrator'],
}

/** Why the role can't, in the one line its disabled action shows; nothing when it can. */
export function whyNot(role: Role, action: EntityAction) {
  if (ALLOWED[action].includes(role)) return undefined

  return `Your role (${role}) can’t ${action}.`
}

/** An inactive entity keeps its history, read-only, with every action hidden (spec: inactive entities). */
export const actionsHidden = (entity: Entity) => entity.status === 'Inactive'
