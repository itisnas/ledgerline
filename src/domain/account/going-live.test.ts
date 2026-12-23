import { describe, expect, it } from 'vitest'
import { defaultAccounts, ukIban } from './going-live'

/** The IBAN standard's own check (ISO 13616), written apart from the code under test so it can't share its mistakes: letters to numbers, the first four moved to the end, mod 97 is 1. */
function passesIbanCheck(iban: string) {
  const compact = iban.replaceAll(' ', '')
  const moved = compact.slice(4) + compact.slice(0, 4)
  const digits = [...moved].map((char) => (/[A-Z]/.test(char) ? String(char.charCodeAt(0) - 55) : char)).join('')

  return BigInt(digits) % 97n === 1n
}

describe('ukIban', () => {
  // The canvas shows GB71 for this account; 82 is the check digits that pass (docs/decisions.md).
  it('builds a UK IBAN from the account number: Ledgerline’s bank and sort codes, grouped in fours', () => {
    // Act
    const iban = ukIban(56791108)

    // Assert
    expect(iban).toBe('GB82 LDGR 4012 3456 7911 08')
  })

  it('passes the IBAN check for any account number', () => {
    // Act
    const ibans = [1, 56791230, 99999999].map(ukIban)

    // Assert
    expect(ibans.every(passesIbanCheck)).toBe(true)
  })
})

describe('defaultAccounts', () => {
  it('opens Operating, Payroll and Client funds in GBP, empty, each with its own IBAN', () => {
    // Act
    const accounts = defaultAccounts('kappa', 0)

    // Assert
    expect(accounts.map(({ name, currency, balance }) => ({ name, currency, balance }))).toEqual([
      { name: 'Operating', currency: 'GBP', balance: 0 },
      { name: 'Payroll', currency: 'GBP', balance: 0 },
      { name: 'Client funds', currency: 'GBP', balance: 0 },
    ])
    expect(new Set(accounts.map((account) => account.iban)).size).toBe(3)
    expect(accounts.every((account) => account.entityId === 'kappa')).toBe(true)
  })

  it('numbers on from the accounts opened before, so no two IBANs repeat', () => {
    // Act
    const [first] = defaultAccounts('kappa', 0)
    const [next] = defaultAccounts('omicron', 3)

    // Assert
    expect([first.iban, next.iban]).toEqual(['GB82 LDGR 4012 3456 7911 08', expect.stringContaining('7914 74')])
  })
})
