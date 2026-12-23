import type { Account, Entity } from '@/contract'

/** Ledgerline's (fictional) bank code and sort code, as the canvas's IBANs have them. */
const BANK = 'LDGR'
const SORT_CODE = '401234'

/** Letters as numbers (A is 10, Z is 35), then mod 97, as ISO 13616 checks an IBAN. */
function mod97(text: string) {
  const digits = [...text].map((char) => (/[A-Z]/.test(char) ? String(char.charCodeAt(0) - 55) : char)).join('')

  return Number(BigInt(digits) % 97n)
}

/** A UK IBAN for one of Ledgerline's account numbers, grouped in fours: "GB71 LDGR 4012 3456 7911 08". */
export function ukIban(accountNumber: number) {
  const bban = `${BANK}${SORT_CODE}${String(accountNumber).padStart(8, '0')}`
  const check = String(98 - mod97(`${bban}GB00`)).padStart(2, '0')

  return `GB${check}${bban}`.replace(/(.{4})/g, '$1 ').trim()
}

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

    return { id: `acc-${accountNumber}`, entityId, name, iban: ukIban(accountNumber), currency: 'GBP', balance: 0 }
  })
}

/** Once its accounts open, an approved entity is live, and whoever applied runs it (spec: becoming Active). */
export function liveEntity<E extends Entity>(entity: E, at: string): E {
  return { ...entity, status: 'Active', role: 'Administrator', updatedAt: at }
}
