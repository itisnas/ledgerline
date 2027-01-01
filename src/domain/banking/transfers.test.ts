import { describe, expect, it } from 'vitest'
import type { Account, Currency, Entity, InternalTransfer } from '@/contract'
import { afterTransfer, amountIn, inSameFamily, receivedLine, sentLine, transferProblem, type Side } from './transfers'

const entity = (id: string, name: string, parentId?: string): Entity => ({
  id,
  name,
  status: 'Active',
  role: 'Administrator',
  updatedAt: '2026-12-14T09:00:00Z',
  parentId,
})

const account = (id: string, entityId: string, name: string, balances: Account['balances']): Account => ({
  id,
  entityId,
  name,
  iban: 'GB26 LDGR 4012 3456 7890 12',
  beneficiary: name.toUpperCase(),
  currency: 'GBP',
  balances,
})

const beta = entity('beta', 'Beta Industries')
const gamma = entity('gamma', 'Gamma Services', 'beta')
const otherChild = entity('other', 'Other Child', 'beta')

const operations: Side = {
  entity: beta,
  account: account('ops', 'beta', 'Operations', [
    { currency: 'GBP', amount: 1_000_00, pending: 400_00 },
    { currency: 'EUR', amount: 50_00 },
  ]),
}
const payroll: Side = {
  entity: beta,
  account: account('pay', 'beta', 'Payroll', [{ currency: 'GBP', amount: 10_00 }]),
}
const clientFunds: Side = {
  entity: gamma,
  account: account('funds', 'gamma', 'Client funds', [{ currency: 'GBP', amount: 0 }]),
}

const asked = (changes: Partial<InternalTransfer> = {}): InternalTransfer => ({
  fromAccountId: 'ops',
  toAccountId: 'pay',
  currency: 'GBP',
  amount: 250_00,
  reference: 'January float',
  ...changes,
})

describe('inSameFamily (spec: a transfer stays in the entity, or between a parent and its sub-account)', () => {
  it.each([
    ['an entity and itself', beta, beta, true],
    ['a parent and its sub-account', beta, gamma, true],
    ['a sub-account and its parent', gamma, beta, true],
    ['two sub-accounts of one parent', gamma, otherChild, false],
    ['two unrelated entities', beta, entity('acme', 'Acme Corp'), false],
  ])('%s', (_pair, one, other, expected) => {
    // Act
    const related = inSameFamily(one, other)

    // Assert
    expect(related).toBe(expected)
  })
})

describe('transferProblem', () => {
  it('allows everything available, pending payments included (user decision)', () => {
    // Act
    const problem = transferProblem(asked({ amount: 1_000_00 }), operations, payroll)

    // Assert
    expect(problem).toBeUndefined()
  })

  it('refuses a penny more than is available', () => {
    // Act
    const problem = transferProblem(asked({ amount: 1_000_01 }), operations, payroll)

    // Assert
    expect(problem).toEqual({
      code: 'insufficient_funds',
      field: 'amount',
      message: 'That’s more than Operations has available',
    })
  })

  it('refuses a currency the sending account doesn’t hold', () => {
    // Act
    const problem = transferProblem(asked({ currency: 'CHF' }), operations, payroll)

    // Assert
    expect(problem).toEqual({ code: 'currency_not_held', field: 'currency', message: 'Operations doesn’t hold CHF' })
  })

  it('allows a currency the receiving account doesn’t hold yet (user decision)', () => {
    // Act
    const problem = transferProblem(asked({ currency: 'EUR', amount: 50_00 }), operations, payroll)

    // Assert
    expect(problem).toBeUndefined()
  })

  it('refuses an account to itself', () => {
    // Act
    const problem = transferProblem(asked({ toAccountId: 'ops' }), operations, operations)

    // Assert
    expect(problem).toEqual({
      code: 'transfer_to_same_account',
      field: 'toAccountId',
      message: 'Choose a different account to transfer to',
    })
  })

  it('refuses an account outside the family', () => {
    // Act
    const problem = transferProblem(asked(), clientFunds, { ...payroll, entity: otherChild })

    // Assert
    expect(problem).toMatchObject({ code: 'transfer_outside_family', field: 'toAccountId' })
  })
})

describe('afterTransfer', () => {
  it('takes the amount from one balance and adds it to the other, leaving pending as it was', () => {
    // Act
    const [from, to] = afterTransfer(asked(), operations.account, payroll.account)

    // Assert
    expect(from.balances[0]).toEqual({ currency: 'GBP', amount: 750_00, pending: 400_00 })
    expect(to.balances).toEqual([{ currency: 'GBP', amount: 260_00 }])
  })

  it('opens a balance in a currency the receiving account didn’t hold, after the ones it had', () => {
    // Act
    const [, to] = afterTransfer(asked({ currency: 'EUR', amount: 50_00 }), operations.account, payroll.account)

    // Assert
    expect(to.balances).toEqual([
      { currency: 'GBP', amount: 10_00 },
      { currency: 'EUR', amount: 50_00 },
    ])
  })
})

describe('A transfer’s two ledger lines', () => {
  const at = '2026-12-15T10:00:00.000Z'

  it('names the other account when both are in one entity', () => {
    // Act
    const out = sentLine(asked(), operations, payroll, { id: 'line-out', at })
    const into = receivedLine(asked(), operations, payroll, { id: 'line-in', at })

    // Assert
    expect(out).toEqual({
      id: 'line-out',
      entityId: 'beta',
      accountId: 'ops',
      at,
      description: 'Transfer to Payroll',
      type: 'Internal transfer',
      reference: 'January float',
      amount: -250_00,
      currency: 'GBP',
    })
    expect(into).toMatchObject({
      id: 'line-in',
      accountId: 'pay',
      description: 'Transfer from Operations',
      amount: 250_00,
    })
  })

  it('names the other entity when it crosses between a parent and its sub-account, as the seed does', () => {
    // Act
    const transfer = asked({ toAccountId: 'funds' })
    const out = sentLine(transfer, operations, clientFunds, { id: 'line-out', at })
    const into = receivedLine(transfer, operations, clientFunds, { id: 'line-in', at })

    // Assert
    expect([out.description, out.entityId]).toEqual(['Transfer to Gamma Services', 'beta'])
    expect([into.description, into.entityId]).toEqual(['Transfer from Beta Industries', 'gamma'])
  })
})

describe('amountIn (an amount as typed, in minor units)', () => {
  it.each<[string, Currency, number | undefined]>([
    ['25,000.00', 'GBP', 25_000_00],
    ['25000', 'GBP', 25_000_00],
    [' 12.5 ', 'GBP', 12_50],
    // 1.15 × 100 is 114.99999999999999 in floating point.
    ['1.15', 'GBP', 1_15],
    ['4800', 'JPY', 4_800],
    ['4800.5', 'JPY', undefined],
    ['1.234', 'GBP', undefined],
    ['25,00', 'GBP', undefined],
    ['-5', 'GBP', undefined],
    ['1e5', 'GBP', undefined],
    ['', 'GBP', undefined],
    ['99999999999999999999', 'GBP', undefined],
  ])('"%s" %s is %s', (typed, currency, expected) => {
    // Act
    const amount = amountIn(typed, currency)

    // Assert
    expect(amount).toBe(expected)
  })
})
