import { describe, expect, it } from 'vitest'
import { balanceEstimate, decimalsOf, leftAfterPending } from './balances'

// Mid rates (spec: FX): a pound buys 1.1883 euros or 194.5 yen, so €59.42 is £50.
describe('balanceEstimate (spec: the estimate converts each balance at mid rates)', () => {
  it('adds what each currency is worth in the one asked for, at mid rates, to the minor unit', () => {
    // Act
    const estimate = balanceEstimate(
      [
        { currency: 'GBP', amount: 100_00 },
        { currency: 'EUR', amount: 59_42 },
      ],
      'GBP',
    )

    // Assert
    expect(estimate).toBe(150_00)
  })

  it('converts into a currency with no minor unit, rounded once at the end', () => {
    // Act
    const estimate = balanceEstimate([{ currency: 'GBP', amount: 1_00 }], 'JPY')

    // Assert
    expect(estimate).toBe(195)
  })

  it('reads a balance in a currency with no minor unit as whole units', () => {
    // Act
    const estimate = balanceEstimate([{ currency: 'JPY', amount: 389 }], 'GBP')

    // Assert
    expect(estimate).toBe(2_00)
  })
})

describe('decimalsOf', () => {
  it('knows the yen has no minor unit, and the rest have two', () => {
    // Act
    const places = [decimalsOf('JPY'), decimalsOf('GBP'), decimalsOf('AED')]

    // Assert
    expect(places).toEqual([0, 2, 2])
  })
})

describe('leftAfterPending', () => {
  it('takes what is pending from what is available (canvas AccountDetail: Total)', () => {
    // Act
    const totals = [
      leftAfterPending({ currency: 'GBP', amount: 973_698_16, pending: 12_500_00 }),
      leftAfterPending({ currency: 'USD', amount: 96_400_00 }),
    ]

    // Assert
    expect(totals).toEqual([961_198_16, 96_400_00])
  })
})
