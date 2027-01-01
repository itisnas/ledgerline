import { ENTITY_STATUS, ROLE, type Account, type Currency, type Entity } from '@/contract'
import { ukIban } from '@/domain/banking/account-details'

const DEFAULT_NAMES = ['Operating', 'Payroll', 'Client funds']

/** The canvas's first account number, and how far apart its account numbers are. */
const FIRST_NUMBER = 56791108
const NUMBER_STEP = 122

/** An account about to open. `beneficiary` is the name payers send to, as the bank writes it. */
type Opening = { id: string; entityId: string; name: string; beneficiary: string; currency: Currency }

/** An empty account, numbered on from the accounts Ledgerline has opened so far. */
export function newAccount(opening: Opening, openedSoFar: number): Account {
  return {
    ...opening,
    iban: ukIban(FIRST_NUMBER + openedSoFar * NUMBER_STEP),
    balances: [{ currency: opening.currency, amount: 0 }],
  }
}

/** An application or a request holds no legal name, so payers send to its name as the bank writes it. */
export const beneficiaryFor = (entityName: string) => entityName.toUpperCase()

/**
 * The three empty GBP accounts every entity opens with when it goes live (spec: when an application becomes Active),
 * numbered in turn. The store names them, so the rule stays pure.
 */
export function defaultAccounts(
  entity: { id: string; name: string },
  openedSoFar: number,
  newId: () => string,
): Account[] {
  const beneficiary = beneficiaryFor(entity.name)

  return DEFAULT_NAMES.map((name, i) =>
    newAccount({ id: newId(), entityId: entity.id, name, beneficiary, currency: 'GBP' }, openedSoFar + i),
  )
}

/** Once its accounts open, an approved entity is live, and whoever applied runs it (spec: becoming Active). */
export function liveEntity<E extends Entity>(entity: E, at: string): E {
  return { ...entity, status: ENTITY_STATUS.active, role: ROLE.administrator, updatedAt: at }
}
