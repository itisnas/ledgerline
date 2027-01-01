import {
  RAIL,
  TRANSACTION_TYPE,
  type Account,
  type Currency,
  type InboundDetails,
  type SimulateInbound,
  type Transaction,
  type TransactionDetails,
  type TransactionLine,
  type TransactionsQuery,
} from '@/contract'
import { includesText } from '@/domain/includes-text'
import { ukDay } from '@/domain/uk-day'
import type { Made } from './transfers'

/** One account's lines of its entity's ledger: the account page lists them, and the account list counts them. */
export const ledgerOf = (transactions: Transaction[], accountId: string) =>
  transactions.filter((transaction) => transaction.accountId === accountId)

/** What the ledger is narrowed to; whatever is left out keeps every line. */
export type LedgerFilter = Omit<TransactionsQuery, 'page' | 'pageSize'>

function matches(line: Transaction, { q = '', accountId, currency, type, from, to }: LedgerFilter) {
  const day = ukDay(new Date(line.at))

  return (
    includesText(`${line.description} ${line.reference}`, q.trim()) &&
    (!accountId || line.accountId === accountId) &&
    (!currency || line.currency === currency) &&
    (!type || line.type === type) &&
    (!from || day >= from) &&
    (!to || day <= to)
  )
}

/** The lines that pass the search and every filter, in the ledger's order. */
export const matchingLines = <Line extends Transaction>(transactions: Line[], filter: LedgerFilter) =>
  transactions.filter((line) => matches(line, filter))

/**
 * Every line with what its account held in its currency after it. Worked back from what the accounts hold now, so it
 * takes the ledger from its latest line back, with none left out: filter the lines after, never before.
 */
export function withBalances<Line extends Transaction>(ledger: Line[], accounts: Pick<Account, 'id' | 'balances'>[]) {
  const keyOf = (accountId: string, currency: Currency) => `${accountId} ${currency}`
  const held = new Map(
    accounts.flatMap(({ id, balances }) => balances.map(({ currency, amount }) => [keyOf(id, currency), amount])),
  )

  return ledger.map((line) => {
    const key = keyOf(line.accountId, line.currency)
    const balanceAfter = held.get(key)
    if (balanceAfter === undefined)
      throw new Error(`${line.accountId} holds no ${line.currency}, yet has line ${line.id}`)

    held.set(key, balanceAfter - line.amount)

    return { ...line, balanceAfter }
  })
}

/** A line as a list has it: who paid in, and their bank details, stay with the one line's own answer. */
export const withoutPayer = ({ inbound: _payer, ...line }: TransactionDetails): TransactionLine => line

const NORTHBANK = { payerIban: 'GB74 NRTH 2045 7741 2398 76', payerBank: 'Northbank plc · Manchester, United Kingdom' }
const HANSE = { payerIban: 'DE89 3704 0044 0532 0130 00', payerBank: 'Hanse Handelsbank · Hamburg, Germany' }

/** Where simulated money comes from, and the rail its currency travels by. */
function originOf(currency: Currency): Omit<InboundDetails, 'payer'> {
  if (currency === 'GBP') return { ...NORTHBANK, rail: RAIL.faster_payments }
  if (currency === 'EUR') return { ...HANSE, rail: RAIL.sepa_credit_transfer }

  return { ...NORTHBANK, rail: RAIL.swift }
}

/** Money a presenter pays in, as the receiving account's ledger has it. */
export const inboundLine = (
  { accountId, currency, amount, payer }: SimulateInbound,
  entityId: string,
  { id, at }: Made,
): Transaction => ({
  id,
  entityId,
  accountId,
  at,
  description: payer,
  type: TRANSACTION_TYPE.payment_in,
  reference: 'Invoice payment',
  amount,
  currency,
  inbound: { payer, ...originOf(currency) },
})
