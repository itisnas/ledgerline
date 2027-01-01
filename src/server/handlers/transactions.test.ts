import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type TransactionsAsked } from '@/contract'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

const transactionsPage = (asked: TransactionsAsked = {}) =>
  apiClient.get(endpoints.entityTransactions, undefined, { id: ACME, ...asked })

describe('asking for transactions', () => {
  it('answers a page of 25, and how many there are', async () => {
    // Act
    const { items, ...page } = await transactionsPage()

    // Assert
    expect(page).toEqual({ page: 1, pageSize: 25, total: 30 })
    expect(items).toHaveLength(25)
  })

  it('filters every line before it takes the page, each with the balance it left in the whole ledger', async () => {
    // Act
    const { items, ...page } = await transactionsPage({
      accountId: VENDORS,
      currency: 'GBP',
      type: 'payment_out',
      page: 2,
      pageSize: 1,
    })

    // Assert
    expect(page).toEqual({ page: 2, pageSize: 1, total: 4 })
    expect(items.map(({ reference, balanceAfter }) => [reference, balanceAfter])).toEqual([['HL-DEC-01', 1_009_499_28]])
  })

  it('leaves out the bank details of whoever paid in', async () => {
    // Act: as it is sent, since the app's own client drops what the contract doesn't name.
    const response = await sendRaw('GET', `/entities/${ACME}/transactions?type=payment_in`)

    // Assert
    const { items } = await response.json()
    expect(items[0].type).toBe('payment_in')
    expect(items.filter((line: object) => 'inbound' in line)).toEqual([])
  })

  it.each([
    ['a filter there isn’t', 'account=acc_1', 'query'],
    ['a sort, as the latest always come first', 'sort=amount', 'query'],
    ['a type there isn’t', 'type=Gift', 'type'],
    ['a day there isn’t', 'from=yesterday', 'from'],
    ['more than 100 a page', 'pageSize=101', 'pageSize'],
  ])('refuses %s (400), naming it, rather than answer with the wrong lines', async (_, query, named) => {
    // Act
    const response = await sendRaw('GET', `/entities/${ACME}/transactions?${query}`)

    // Assert
    expect(response.status).toBe(400)
    expect(Object.keys((await response.json()).errors)).toEqual([named])
  })
})

describe('one transaction', () => {
  const transaction = (transactionId: string) =>
    apiClient.get(endpoints.entityTransaction, undefined, { id: ACME, transactionId })

  it('says who paid in, from where, and the balance it left', async () => {
    // Act
    const line = await transaction('INB-77120')

    // Assert
    expect(line).toMatchObject({
      amount: 18_000_00,
      balanceAfter: 184_250_00,
      inbound: { payer: 'Corvo Logistics GmbH', payerIban: 'DE89 3704 0044 0532 0130 00' },
    })
  })

  it.each([
    ['there isn’t', 'TXN-1'],
    ['in another of the user’s entities', 'TXN-91208'],
  ])('is missing (404) when it is one %s', async (_, transactionId) => {
    // Act
    const answer = transaction(transactionId)

    // Assert
    await expect(answer).rejects.toMatchObject({ status: 404, problem: { code: 'transaction_not_found' } })
  })
})
