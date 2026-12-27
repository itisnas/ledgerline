import type { Entity, SubAccountRequest } from '@/contract'
import { access, REQUEST_SUB_ACCOUNTS, type Membership } from './access'

/** Under a parent entity. */
export const isSubAccount = (entity: { parentId?: string }) => entity.parentId !== undefined

/** What stops an entity having sub-accounts, if anything: they are one level deep (spec: global dashboard). */
export const parentProblem = (entity: { parentId?: string }) =>
  isSubAccount(entity) ? 'A sub-account can’t have sub-accounts of its own' : undefined

/** Whether its user may ask for a sub-account under it: a live, top-level entity they administer. */
export const mayHaveSubAccount = (entity: Membership & { parentId?: string }) =>
  !parentProblem(entity) && access(entity, REQUEST_SUB_ACCOUNTS).kind === 'allowed'

/** The account a sub-account opens with (spec: global dashboard). */
export const MAIN_ACCOUNT = 'Main account'

/** The live entity an approved request becomes, run by the Administrator who asked. */
export const subAccountFrom = (request: SubAccountRequest, id: string, at: string): Entity => ({
  id,
  name: request.name,
  type: 'Sub-account',
  status: 'Active',
  role: 'Administrator',
  updatedAt: at,
  parentId: request.entityId,
  purpose: request.purpose,
})
