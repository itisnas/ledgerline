import { ENTITY_STATUS, PROBLEM_CODE, ROLE, ROLES, type EntityStatus, type Role } from '@/contract'
import { isApplication, isInPreview } from '@/domain/onboarding/applications'

// Each permission, as `thing:action` (spec: roles and permissions), named for what it lets someone do.
export const VIEW_BANKING = 'banking:read'
export const MAKE_PAYMENTS = 'payments:create'
export const MANAGE_PAYEES = 'payees:manage'
export const APPROVE_PAYMENTS = 'payments:approve'
export const BOOK_TRADES = 'trades:book'
export const EXPORT = 'exports:create'
export const MANAGE_USERS = 'users:manage'
export const REQUEST_SUB_ACCOUNTS = 'sub-accounts:request'
export const REQUEST_IBANS = 'ibans:request'

/** What someone may do in an entity: one of the constants above. */
export type Permission =
  | typeof VIEW_BANKING
  | typeof MAKE_PAYMENTS
  | typeof MANAGE_PAYEES
  | typeof APPROVE_PAYMENTS
  | typeof BOOK_TRADES
  | typeof EXPORT
  | typeof MANAGE_USERS
  | typeof REQUEST_SUB_ACCOUNTS
  | typeof REQUEST_IBANS

/** What access asks of an entity: its name, the user's role in it, and whether it's still active. */
export type Membership = { name: string; role: Role; status: EntityStatus }

/** Why access is refused, as the API's code. */
export type AccessRefusal =
  typeof PROBLEM_CODE.role_not_allowed | typeof PROBLEM_CODE.entity_inactive | typeof PROBLEM_CODE.entity_not_live

/** Allowed; or still in view but disabled, or not shown at all: both say why, in words and as the API's code. */
export type Access = { kind: 'allowed' } | { kind: 'disabled' | 'hidden'; code: AccessRefusal; reason: string }

/** `changes` is false for what only reads, which an inactive entity still allows. */
type Rule = { roles: Role[]; doing: string; changes: boolean }

/** Each role in words: on its badge, and in the reason an action is refused. */
export const ROLE_LABEL: Record<Role, string> = {
  administrator: 'Administrator',
  approver: 'Approver',
  reviewer: 'Reviewer',
  viewer: 'Viewer',
}

/** The spec's permissions table, one row each; `doing` finishes its disabled reason. */
const RULES: Record<Permission, Rule> = {
  [VIEW_BANKING]: { roles: ROLES, doing: 'see balances', changes: false },
  // The spec's row also covers bulk uploads, bills and invoices.
  [MAKE_PAYMENTS]: { roles: [ROLE.administrator, ROLE.approver, ROLE.reviewer], doing: 'make payments', changes: true },
  // The same spec row as payments, named apart so each button says what it asks for.
  [MANAGE_PAYEES]: { roles: [ROLE.administrator, ROLE.approver, ROLE.reviewer], doing: 'manage payees', changes: true },
  [APPROVE_PAYMENTS]: { roles: [ROLE.administrator, ROLE.approver], doing: 'approve payments', changes: true },
  [BOOK_TRADES]: { roles: [ROLE.administrator, ROLE.approver], doing: 'book trades', changes: true },
  [EXPORT]: { roles: ROLES, doing: 'export', changes: false },
  [MANAGE_USERS]: { roles: [ROLE.administrator], doing: 'manage users', changes: true },
  [REQUEST_SUB_ACCOUNTS]: { roles: [ROLE.administrator], doing: 'request sub-accounts', changes: true },
  // The same spec row as sub-accounts, named apart so each button says what it asks for.
  [REQUEST_IBANS]: { roles: [ROLE.administrator], doing: 'request virtual IBANs', changes: true },
}

/** An inactive entity keeps its history, read-only, with every action hidden (spec: inactive entities). */
export const isInactive = (membership: { status: EntityStatus }) => membership.status === ENTITY_STATUS.inactive

/** Whether the role may, inactive or not: for rules that ask about a role, not an entity. */
export const roleMay = (role: Role, permission: Permission) => RULES[permission].roles.includes(role)

/** Whether this entity's user may. Hidden still says why, for a form that shows read-only rather than not at all. */
export function access(membership: Membership, permission: Permission): Access {
  const { doing, changes } = RULES[permission]
  if (changes && isInactive(membership)) {
    return { kind: 'hidden', code: PROBLEM_CODE.entity_inactive, reason: 'This entity is no longer active.' }
  }
  // Before it goes live an entity's banking is a preview: every action in view, none of them possible (spec: preview mode).
  if (permission !== VIEW_BANKING && isInPreview(membership)) {
    return { kind: 'disabled', code: PROBLEM_CODE.entity_not_live, reason: `Available once ${membership.name} is live` }
  }
  if (changes && isApplication(membership)) {
    return { kind: 'hidden', code: PROBLEM_CODE.entity_not_live, reason: 'This entity isn’t live yet.' }
  }

  if (roleMay(membership.role, permission)) return { kind: 'allowed' }

  return {
    kind: 'disabled',
    code: PROBLEM_CODE.role_not_allowed,
    reason: `Your role (${ROLE_LABEL[membership.role]}) can’t ${doing}.`,
  }
}
