import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type InternalTransfer, type Role } from '@/contract'
import {
  BETA_OPERATIONS,
  CONTRACTORS,
  DELTA_MAIN,
  EPSILON_CLIENT_MONEY,
  EPSILON_OPERATING,
  GAMMA_OPERATING,
  VENDORS,
} from '@/server/seeds/account-ids'
import { ACME, BETA, GAMMA } from '@/server/seeds/entity-ids'
import { refreshPage, startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { apiClient, type ApiError } from '@/web/api/client'

const server = startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

const asked = (changes: Partial<InternalTransfer> = {}): InternalTransfer => ({
  fromAccountId: VENDORS,
  toAccountId: CONTRACTORS,
  currency: 'GBP',
  amount: 25_000_00,
  reference: 'January float',
  ...changes,
})

const send = (transfer: InternalTransfer, idempotencyKey?: string) =>
  apiClient.send(endpoints.internalTransfer, transfer, { idempotencyKey })

const failureOf = (sent: Promise<unknown>) =>
  sent.then(
    () => undefined,
    (e: ApiError) => e,
  )

const accountsOf = (id: string) => apiClient.get(endpoints.entityAccounts, undefined, { id })
/** Every line: no seeded ledger has more than a page holds at most. */
const ledgerOf = async (id: string) =>
  (await apiClient.get(endpoints.entityTransactions, undefined, { id, pageSize: 100 })).items

async function balanceOf(entityId: string, accountId: string, currency: string) {
  const account = (await accountsOf(entityId)).find((candidate) => candidate.id === accountId)

  return account?.balances.find((balance) => balance.currency === currency)?.amount
}

const setRole = (entityId: string, role: Role) =>
  apiClient.send(endpoints.updateDemoSettings, { role: { entityId, role } })

/** Everything a transfer could change, to show that a refused one changed nothing. */
const everything = () => Promise.all([ACME, BETA, GAMMA].flatMap((id) => [accountsOf(id), ledgerOf(id)]))

describe('POST /internal-transfers', () => {
  it('moves the money at once, with a line in each account’s ledger, and answers with the sender’s', async () => {
    // Act
    const line = await send(asked())

    // Assert
    expect(await balanceOf(ACME, VENDORS, 'GBP')).toBe(973_698_16 - 25_000_00)
    expect(await balanceOf(ACME, CONTRACTORS, 'GBP')).toBe(612_682_75 + 25_000_00)
    const added = (await ledgerOf(ACME)).filter((transaction) => transaction.reference === 'January float')
    expect(added.map(({ accountId, description, amount }) => [accountId, description, amount])).toEqual([
      [VENDORS, 'Transfer to Contractors', -25_000_00],
      [CONTRACTORS, 'Transfer from Vendors', 25_000_00],
    ])
    expect(added[0]).toEqual(line)
  })

  it.each([
    ['from a parent to its sub-account', BETA_OPERATIONS, GAMMA_OPERATING, -100_00],
    ['from a sub-account to its parent', GAMMA_OPERATING, BETA_OPERATIONS, 100_00],
  ])('crosses %s', async (_way, fromAccountId, toAccountId, change) => {
    // Act
    await send(asked({ fromAccountId, toAccountId, amount: 100_00 }))

    // Assert
    expect(await balanceOf(BETA, BETA_OPERATIONS, 'GBP')).toBe(602_510_86 + change)
    expect(await balanceOf(GAMMA, GAMMA_OPERATING, 'GBP')).toBe(346_109_90 - change)
  })

  it('opens a balance the receiving account didn’t have', async () => {
    // Act
    await send(asked({ currency: 'CHF', amount: 1_000_00 }))

    // Assert
    expect(await balanceOf(ACME, CONTRACTORS, 'CHF')).toBe(1_000_00)
  })

  it('answers a repeated Idempotency-Key with the first answer, and moves the money once', async () => {
    // Arrange
    const first = await send(asked(), 'float')

    // Act
    const again = await send(asked(), 'float')

    // Assert
    expect(again).toEqual(first)
    expect(await balanceOf(ACME, VENDORS, 'GBP')).toBe(973_698_16 - 25_000_00)
    expect(await balanceOf(ACME, CONTRACTORS, 'GBP')).toBe(612_682_75 + 25_000_00)
  })

  it('refuses a key already used for a different transfer, and moves nothing more', async () => {
    // Arrange
    await send(asked({ amount: 100_00 }), 'float')

    // Act
    const error = await failureOf(send(asked({ amount: 9_999_00 }), 'float'))

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([
      422,
      'This Idempotency-Key was already used for another request',
    ])
    expect(await balanceOf(ACME, VENDORS, 'GBP')).toBe(973_698_16 - 100_00)
  })

  it('decides a refused transfer afresh when it is sent again with the same key', async () => {
    // Arrange
    await setRole(ACME, 'Viewer')
    const refusal = await failureOf(send(asked(), 'float'))
    await setRole(ACME, 'Administrator')

    // Act
    await send(asked(), 'float')

    // Assert
    expect(refusal?.status).toBe(403)
    expect(await balanceOf(ACME, VENDORS, 'GBP')).toBe(973_698_16 - 25_000_00)
  })

  it('survives a refresh', async () => {
    // Arrange
    await send(asked())

    // Act
    await refreshPage(server)

    // Assert
    expect(await balanceOf(ACME, VENDORS, 'GBP')).toBe(973_698_16 - 25_000_00)
  })

  it.each<[string, Partial<InternalTransfer>, number, string]>([
    ['more than is available', { amount: 973_698_17 }, 422, 'That’s more than Vendors has available'],
    ['a currency the sender doesn’t hold', { currency: 'JPY' }, 422, 'Vendors doesn’t hold JPY'],
    ['an account to itself', { toAccountId: VENDORS }, 422, 'Choose a different account to transfer to'],
    [
      'an unrelated entity',
      { toAccountId: BETA_OPERATIONS },
      422,
      'Choose an account in this entity, its parent or its sub-accounts',
    ],
    ['an account that isn’t there', { toAccountId: 'acc_nowhere0' }, 404, 'No such account'],
    ['nothing at all', { amount: 0 }, 400, 'The request doesn’t match the API'],
    ['a negative amount', { amount: -1 }, 400, 'The request doesn’t match the API'],
    ['no reference', { reference: '  ' }, 400, 'The request doesn’t match the API'],
    [
      'a role that can’t make payments',
      { fromAccountId: EPSILON_CLIENT_MONEY, toAccountId: EPSILON_OPERATING },
      403,
      'Your role (Viewer) can’t make payments.',
    ],
    ['an inactive entity', { fromAccountId: DELTA_MAIN }, 403, 'This entity is no longer active.'],
  ])('refuses %s, and changes nothing', async (_what, changes, status, title) => {
    // Arrange
    const before = await everything()

    // Act
    const error = await failureOf(send(asked(changes)))

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([status, title])
    expect(await everything()).toEqual(before)
  })

  it.each([
    ['the sender', BETA],
    ['the receiver', GAMMA],
  ])('needs the payments role on both sides: a Viewer in %s is refused', async (_side, entityId) => {
    // Arrange
    await setRole(entityId, 'Viewer')

    // Act
    const error = await failureOf(send(asked({ fromAccountId: BETA_OPERATIONS, toAccountId: GAMMA_OPERATING })))

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([403, 'Your role (Viewer) can’t make payments.'])
  })

  it('answers 404 for someone else’s account, as for one that isn’t there', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const error = await failureOf(send(asked()))

    // Assert
    expect([error?.status, error?.problem?.title]).toEqual([404, 'No such account'])
  })

  it('fails with the payments service, leaving both balances as they were; sent again, it moves once', async () => {
    // Arrange
    await apiClient.send(endpoints.updateDemoHealth, { mode: 'partial', partialService: 'payments' })
    const error = await failureOf(send(asked(), 'float'))
    const during = await balanceOf(ACME, VENDORS, 'GBP')
    await apiClient.send(endpoints.updateDemoHealth, { mode: 'healthy' })

    // Act
    await send(asked(), 'float')

    // Assert
    expect([error?.status, during]).toEqual([503, 973_698_16])
    expect(await balanceOf(ACME, VENDORS, 'GBP')).toBe(973_698_16 - 25_000_00)
  })
})
