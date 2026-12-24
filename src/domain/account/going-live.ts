import type { Account, Entity } from '@/contract'
import { ukIban } from '@/domain/banking/account-details'

const DEFAULT_NAMES = ['Operating', 'Payroll', 'Client funds']

/** The canvas's first account number, and how far apart its account numbers are. */
const FIRST_NUMBER = 56791108
const NUMBER_STEP = 122

/**
 * The three empty GBP accounts every entity opens with when it goes live (spec: when an application becomes Active),
 * numbered on from the accounts Ledgerline has opened so far.
 */
export function defaultAccounts(entityId: string, openedSoFar: number): Account[] {
  return DEFAULT_NAMES.map((name, i) => {
    const accountNumber = FIRST_NUMBER + (openedSoFar + i) * NUMBER_STEP

    return {
      id: `acc-${accountNumber}`,
      entityId,
      name,
      iban: ukIban(accountNumber),
      currency: 'GBP',
      balances: [{ currency: 'GBP', amount: 0 }],
    }
  })
}

/** Once its accounts open, an approved entity is live, and whoever applied runs it (spec: becoming Active). */
export function liveEntity<E extends Entity>(entity: E, at: string): E {
  return { ...entity, status: 'Active', role: 'Administrator', updatedAt: at }
}
