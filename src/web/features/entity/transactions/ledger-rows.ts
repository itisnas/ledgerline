import type { AccountListing, SampleTransaction, TransactionLine, TransactionsAsked } from '@/contract'
import { csvOf } from '@/web/lib/csv'
import { TRANSACTION_TYPE_LABEL } from '@/web/lib/banking-labels'
import { plainAmount } from '@/web/lib/money'
import { accountNames } from '../account-names'

/** A line as the table draws it: a preview's sample has no time and left no balance. */
export type LedgerRow = SampleTransaction & { at?: string; balanceAfter?: number }

/** Whether the balances read as one running balance: only one account's lines in one currency do (spec: Transactions). */
export const hasRunningBalance = ({ accountId, currency }: TransactionsAsked) => Boolean(accountId && currency)

/** Each line with its account's name. */
export function rowsOf(lines: TransactionLine[], accounts: Pick<AccountListing, 'id' | 'name'>[]): LedgerRow[] {
  const nameOf = accountNames(accounts)

  return lines.map((line) => ({ ...line, account: nameOf(line.accountId) }))
}

const HEADER = ['Date and time', 'Description', 'Type', 'Account', 'Reference', 'Amount', 'Currency']
export const BALANCE_HEADER = [...HEADER, 'Running balance']

/** A line's cells, its time in full so it sorts and converts cleanly. */
export function lineCells(row: LedgerRow, withBalance: boolean) {
  const { at = '', description, type, account, reference, amount, currency, balanceAfter } = row
  const cells = [
    at,
    description,
    TRANSACTION_TYPE_LABEL[type],
    account,
    reference,
    plainAmount(amount, currency),
    currency,
  ]

  return withBalance ? [...cells, balanceAfter === undefined ? '' : plainAmount(balanceAfter, currency)] : cells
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
