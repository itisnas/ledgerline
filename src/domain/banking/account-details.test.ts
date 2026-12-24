import { describe, expect, it } from 'vitest'
import { accountNumberOf, BIC, sortCodeOf, ukIban } from './account-details'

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

const IBAN = 'GB82 LDGR 4012 3456 7911 08'

describe('an account’s UK details, read from its IBAN', () => {
  it('has the sort code and account number the IBAN holds, and Ledgerline’s BIC', () => {
    // Act
    const details = [sortCodeOf(IBAN), accountNumberOf(IBAN), BIC]

    // Assert
    expect(details).toEqual(['40-12-34', '56791108', 'LDGRGB2L'])
  })
})
