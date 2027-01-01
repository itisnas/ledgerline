import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type InternalTransfer } from '@/contract'
import { CONTRACTORS, GAMMA_OPERATING, VENDORS } from '@/server/seeds/account-ids'
import { ACME } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

const statementsOf = (accountId: string) =>
  apiClient.get(endpoints.accountStatements, undefined, { id: ACME, accountId })
const statementOf = (accountId: string, month: string) =>
  apiClient.get(endpoints.accountStatement, undefined, { id: ACME, accountId, month })

describe('an account’s statements (spec: Download statement)', () => {
  it('are listed the latest first, this month’s not complete', async () => {
    // Act
    const statements = await statementsOf(CONTRACTORS)

    // Assert
    expect(statements).toEqual([
      { month: '2026-12', complete: false },
      { month: '2026-11', complete: true },
    ])
  })

  it('has a transfer as soon as it is made, and closes on what the account then holds', async () => {
    // Arrange
    const [before] = (await statementOf(VENDORS, '2026-12')).currencies
    const transfer: InternalTransfer = {
      fromAccountId: VENDORS,
      toAccountId: CONTRACTORS,
      currency: 'GBP',
      amount: 1_000_00,
      reference: 'Float',
    }
    await apiClient.send(endpoints.internalTransfer, transfer, { idempotencyKey: 'float' })

    // Act
    const [pounds] = (await statementOf(VENDORS, '2026-12')).currencies

    // Assert
    expect(pounds.opening).toBe(before.opening)
    expect(pounds.closing).toBe(before.closing - 1_000_00)
    expect(pounds.lines.at(-1)).toMatchObject({ amount: -1_000_00, balanceAfter: pounds.closing })
  })

  it('has none for a month before the account’s first transaction (404)', async () => {
    // Act
    const asked = statementOf(CONTRACTORS, '2026-10')

    // Assert
    await expect(asked).rejects.toMatchObject({ status: 404, problem: { code: 'statement_not_found' } })
  })

  it.each([
    ['the list', () => statementsOf(GAMMA_OPERATING)],
    ['a month', () => statementOf(GAMMA_OPERATING, '2026-12')],
  ])('answers as if another entity’s account isn’t there: %s (404)', async (_, ask) => {
    // Act
    const asked = ask()

    // Assert
    await expect(asked).rejects.toMatchObject({ status: 404, problem: { code: 'account_not_found' } })
  })
})
