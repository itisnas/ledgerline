/** Under a parent entity. */
export const isSubAccount = (entity: { parentId?: string }) => entity.parentId !== undefined

/** What stops an entity having sub-accounts, if anything: they are one level deep (spec: global dashboard). */
export const parentProblem = (entity: { parentId?: string }) =>
  isSubAccount(entity) ? 'A sub-account can’t have sub-accounts of its own' : undefined
