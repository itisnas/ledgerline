import { describe, expect, it } from 'vitest'
import { MID_RATES, balanceEstimate, decimalsOf, leftAfterPending } from './balances'

describe('balanceEstimate (spec: the estimate converts each balance at mid rates)', () => {
  it('adds what each currency is worth in the one asked for, at mid rates, to the minor unit', () => {
    // Act
    const estimate = balanceEstimate(
      [
        { currency: 'GBP', amount: 100_00 },
        { currency: 'EUR', amount: Math.round(MID_RATES.EUR * 50_00) },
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
    expect(estimate).toBe(Math.round(MID_RATES.JPY))
  })

  it('reads a balance in a currency with no minor unit as whole units', () => {
    // Act
    const estimate = balanceEstimate([{ currency: 'JPY', amount: Math.round(MID_RATES.JPY * 2) }], 'GBP')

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
