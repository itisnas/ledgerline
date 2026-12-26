import type { AccountListing, SampleTransaction, Transaction } from '@/contract'
import { matchingLines, runningBalances } from '@/domain/banking/ledger'
import { decimalsOf } from '@/domain/banking/balances'
import { csvOf } from '@/web/lib/csv'
import type { LedgerSearch } from './ledger-search'

/** A line as the table draws it: a preview's sample has no time, and only a filtered ledger has a running balance. */
export type LedgerRow = SampleTransaction & { at?: string; balance?: number }

/** The one account the search names; none when it names none, or one that isn't the entity's. */
export const accountIn = (accounts: AccountListing[], { account: id }: LedgerSearch) =>
  accounts.find((account) => account.id === id)

/** Whether each row has a running balance: only one account and one currency have one to run (spec: Transactions). */
export const hasBalance = (accounts: AccountListing[], search: LedgerSearch) =>
  Boolean(accountIn(accounts, search) && search.currency)

function balancesIn(transactions: Transaction[], accounts: AccountListing[], search: LedgerSearch) {
  const account = accountIn(accounts, search)
  if (!account || !search.currency) return undefined

  return runningBalances(transactions, account, search.currency)
}

/** The lines the search leaves, latest first, each with its account's name and any running balance. */
export function rowsOf(transactions: Transaction[], accounts: AccountListing[], search: LedgerSearch): LedgerRow[] {
  const names = new Map(accounts.map(({ id, name }) => [id, name]))
  const balances = balancesIn(transactions, accounts, search)
  const { q, currency, type, from, to } = search
  const accountId = accountIn(accounts, search)?.id

  return matchingLines(transactions, { q, accountId, currency, type, from, to }).map((line) => ({
    ...line,
    account: names.get(line.accountId) ?? '',
    balance: balances?.get(line.id),
  }))
}

const HEADER = ['Date and time', 'Description', 'Type', 'Account', 'Reference', 'Amount', 'Currency']
export const BALANCE_HEADER = [...HEADER, 'Running balance']

/** An amount a spreadsheet reads as a number, e.g. "-50000.00". */
function plainAmount(minor: number, currency: LedgerRow['currency']) {
  const decimals = decimalsOf(currency)

  return (minor / 10 ** decimals).toFixed(decimals)
}

/** A line's cells, its time in full so it sorts and converts cleanly. */
export function lineCells(row: LedgerRow, withBalance: boolean) {
  const { at = '', description, type, account, reference, amount, currency, balance } = row
  const cells = [at, description, type, account, reference, plainAmount(amount, currency), currency]

  return withBalance ? [...cells, balance === undefined ? '' : plainAmount(balance, currency)] : cells
}

/** A balance on its own, e.g. a statement's opening one, in the same columns: only a line has a time or an amount. */
export const balanceCells = (name: string, account: string, balance: number, currency: LedgerRow['currency']) => [
  '',
  name,
  '',
  account,
  '',
  '',
  currency,
  plainAmount(balance, currency),
]

/** The rows as CSV. */
export const ledgerCsv = (rows: LedgerRow[], withBalance: boolean) =>
  csvOf([withBalance ? BALANCE_HEADER : HEADER, ...rows.map((row) => lineCells(row, withBalance))])
