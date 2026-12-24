import type { Account, Entity } from '@/contract'
import { ukIban } from '@/domain/banking/account-details'

const DEFAULT_NAMES = ['Operating', 'Payroll', 'Client funds']

/** The canvas's first account number, and how far apart its account numbers are. */
const FIRST_NUMBER = 56791108
const NUMBER_STEP = 122

/** The entity whose accounts open: its id, and the name payers send to. */
type Opening = { id: string; name: string }

/**
 * The three empty GBP accounts every entity opens with when it goes live (spec: when an application becomes Active),
 * numbered on from the accounts Ledgerline has opened so far. The store names them, so the rule stays pure.
 */
export function defaultAccounts(entity: Opening, openedSoFar: number, newId: () => string): Account[] {
  return DEFAULT_NAMES.map((name, i) => {
    const accountNumber = FIRST_NUMBER + (openedSoFar + i) * NUMBER_STEP

    return {
      id: newId(),
      entityId: entity.id,
      name,
      iban: ukIban(accountNumber),
      // An application holds no legal name, so payers send to its name as the bank writes it.
      beneficiary: entity.name.toUpperCase(),
      currency: 'GBP',
      balances: [{ currency: 'GBP', amount: 0 }],
    }
  })
}

/** Once its accounts open, an approved entity is live, and whoever applied runs it (spec: becoming Active). */
export function liveEntity<E extends Entity>(entity: E, at: string): E {
  return { ...entity, status: 'Active', role: 'Administrator', updatedAt: at }
}
