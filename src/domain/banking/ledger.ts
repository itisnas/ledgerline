import type {
  AccountListing,
  Currency,
  InboundDetails,
  SimulateInbound,
  Transaction,
  TransactionType,
} from '@/contract'
import { includesText } from '@/domain/includes-text'
import { ukDay } from '@/domain/uk-day'
import type { Made } from './transfers'

/** One account's lines of its entity's ledger: the account page lists them, and the account list counts them. */
export const ledgerOf = (transactions: Transaction[], accountId: string) =>
  transactions.filter((transaction) => transaction.accountId === accountId)

/** What the ledger is narrowed to; whatever is left out keeps every line. */
export type LedgerFilter = {
  q?: string
  accountId?: string
  currency?: Currency
  type?: TransactionType
  /** The first and last UK days, both included, e.g. "2026-12-01". */
  from?: string
  to?: string
}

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
export const matchingLines = (transactions: Transaction[], filter: LedgerFilter) =>
  transactions.filter((line) => matches(line, filter))

/** What an account's balances are worked back from: what it holds now, and how many lines that counts. */
export type LedgerAccount = Pick<AccountListing, 'id' | 'balances' | 'transactions'>

/** Whether the account and the ledger are from the same moment: they count the same lines. */
export const inStep = (transactions: Transaction[], { id, transactions: count }: LedgerAccount) =>
  ledgerOf(transactions, id).length === count

/**
 * What the account held in a currency after each of its lines, by line id. Worked back from what it holds now, over
 * the whole ledger, latest first: a search or a date range hides lines but never changes what they left. None while
 * the account and the ledger are from different moments: every figure would be wrong.
 */
export function runningBalances(transactions: Transaction[], account: LedgerAccount, currency: Currency) {
  const after = new Map<string, number>()
  const held = account.balances.find((balance) => balance.currency === currency)
  if (!held || !inStep(transactions, account)) return after

  let balance = held.amount
  for (const line of matchingLines(transactions, { accountId: account.id, currency })) {
    after.set(line.id, balance)
    balance -= line.amount
  }

  return after
}

const NORTHBANK = { payerIban: 'GB74 NRTH 2045 7741 2398 76', payerBank: 'Northbank plc · Manchester, United Kingdom' }
const HANSE = { payerIban: 'DE89 3704 0044 0532 0130 00', payerBank: 'Hanse Handelsbank · Hamburg, Germany' }

/** Where simulated money comes from, and the rail its currency travels by. */
function originOf(currency: Currency): Omit<InboundDetails, 'payer'> {
  if (currency === 'GBP') return { ...NORTHBANK, rail: 'Faster Payments' }
  if (currency === 'EUR') return { ...HANSE, rail: 'SEPA Credit Transfer' }

  return { ...NORTHBANK, rail: 'SWIFT' }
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
  type: 'Payment in',
  reference: 'Invoice payment',
  amount,
  currency,
  inbound: { payer, ...originOf(currency) },
})
