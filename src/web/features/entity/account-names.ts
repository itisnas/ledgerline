import type { AccountListing } from '@/contract'

/** Looks an account's name up by its id; blank for one that isn't among them. */
export function accountNames(accounts: Pick<AccountListing, 'id' | 'name'>[]) {
  const names = new Map(accounts.map(({ id, name }) => [id, name]))

  return (id: string) => names.get(id) ?? ''
}
