import { ENTITY_STATUS, ENTITY_TYPE, ROLE, type Entity, type SubAccountRequest } from '@/contract'
import { access, REQUEST_SUB_ACCOUNTS, type Membership } from './access'

/** Under a parent entity. */
export const isSubAccount = (entity: { parentId?: string }) => entity.parentId !== undefined

/**
 * Whether its user may ask for a sub-account under it: a live entity they administer, and top-level, as sub-accounts
 * are one level deep (spec: global dashboard).
 */
export const mayHaveSubAccount = (entity: Membership & { parentId?: string }) =>
  !isSubAccount(entity) && access(entity, REQUEST_SUB_ACCOUNTS).kind === 'allowed'

/** The account a sub-account opens with (spec: global dashboard). */
export const MAIN_ACCOUNT = 'Main account'

/** The live entity an approved request becomes, run by the Administrator who asked. */
export const subAccountFrom = (request: SubAccountRequest, id: string, at: string): Entity => ({
  id,
  name: request.name,
  type: ENTITY_TYPE.sub_account,
  status: ENTITY_STATUS.active,
  role: ROLE.administrator,
  updatedAt: at,
  parentId: request.entityId,
  purpose: request.purpose,
})
