import { describe, expect, it } from 'vitest'
import { defaultAccounts } from './going-live'

/** Ids in order, so a test can tell which account got which. */
const counter = () => {
  let next = 0

  return () => `acc_${++next}`
}

describe('defaultAccounts', () => {
  it('opens Operating, Payroll and Client funds in GBP, empty, each with its own IBAN', () => {
    // Act
    const accounts = defaultAccounts({ id: 'kappa', name: 'Kappa Logistics' }, 0, counter())

    // Assert
    expect(accounts.map(({ name, currency, balances }) => ({ name, currency, balances }))).toEqual([
      { name: 'Operating', currency: 'GBP', balances: [{ currency: 'GBP', amount: 0 }] },
      { name: 'Payroll', currency: 'GBP', balances: [{ currency: 'GBP', amount: 0 }] },
      { name: 'Client funds', currency: 'GBP', balances: [{ currency: 'GBP', amount: 0 }] },
    ])
    expect(new Set(accounts.map((account) => account.iban)).size).toBe(3)
    expect(accounts.every((account) => account.entityId === 'kappa')).toBe(true)
  })

  it('names each account with a new id from the store', () => {
    // Act
    const accounts = defaultAccounts({ id: 'kappa', name: 'Kappa Logistics' }, 0, counter())

    // Assert
    expect(accounts.map((account) => account.id)).toEqual(['acc_1', 'acc_2', 'acc_3'])
  })

  it('pays each to the entity’s name in capitals, as the bank holds it', () => {
    // Act
    const accounts = defaultAccounts({ id: 'kappa', name: 'Kappa Logistics' }, 0, counter())

    // Assert
    expect(accounts.map((account) => account.beneficiary)).toEqual([
      'KAPPA LOGISTICS',
      'KAPPA LOGISTICS',
      'KAPPA LOGISTICS',
    ])
  })

  it('numbers on from the accounts opened before, so no two IBANs repeat', () => {
    // Act
    const [first] = defaultAccounts({ id: 'kappa', name: 'Kappa Logistics' }, 0, counter())
    const [next] = defaultAccounts({ id: 'omicron', name: 'Omicron Ltd' }, 3, counter())

    // Assert
    expect([first.iban, next.iban]).toEqual(['GB82 LDGR 4012 3456 7911 08', expect.stringContaining('7914 74')])
  })
})
