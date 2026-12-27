import type { Balance, Currency, Transaction } from '@/contract'
import { ukDay } from '@/domain/uk-day'
import { inStep, ledgerOf, matchingLines, runningBalances, type LedgerAccount } from './ledger'

/** A moment's month in the UK, e.g. "2026-12", which sorts as text. */
export const ukMonth = (at: Date) => ukDay(at).slice(0, 7)

function monthBefore(month: string) {
  const date = new Date(`${month}-01T00:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() - 1)

  return date.toISOString().slice(0, 7)
}

/**
 * The months an account has statements for, the latest first: this one, back to its first transaction's. Nothing says
 * what an account held before its ledger starts, or when it opened.
 */
export function statementMonths(transactions: Transaction[], accountId: string, now: Date) {
  const firstLine = ledgerOf(transactions, accountId).at(-1)
  const firstMonth = firstLine && ukMonth(new Date(firstLine.at))
  let month = ukMonth(now)
  const months = [month]

  while (firstMonth && month > firstMonth) {
    month = monthBefore(month)
    months.push(month)
  }

  return months
}

type StatementLine = Transaction & { balance?: number }

/** One currency's month: what the account held before its lines, the lines, the oldest first, and what they left. */
export type CurrencyStatement = { currency: Currency; opening: number; lines: StatementLine[]; closing: number }

const total = (lines: Transaction[]) => lines.reduce((sum, line) => sum + line.amount, 0)

function currencyStatement(
  transactions: Transaction[],
  account: LedgerAccount,
  month: string,
  { currency, amount }: Balance,
): CurrencyStatement {
  const ledger = matchingLines(transactions, { accountId: account.id, currency })
  const balances = runningBalances(transactions, account, currency)
  const monthOf = (line: Transaction) => ukMonth(new Date(line.at))

  const lines = ledger.filter((line) => monthOf(line) === month)
  const closing = amount - total(ledger.filter((line) => monthOf(line) > month))

  return {
    currency,
    opening: closing - total(lines),
    lines: lines.map((line) => ({ ...line, balance: balances.get(line.id) })).toReversed(),
    closing,
  }
}

/**
 * An account's month, in every currency it holds or in one. Only money that has moved counts: a pending payment has no
 * line until it is sent. None while the account and the ledger are from different moments, as every balance would be
 * wrong.
 */
export function statementOf(
  transactions: Transaction[],
  account: LedgerAccount,
  month: string,
  currency?: Currency,
): CurrencyStatement[] | undefined {
  if (!inStep(transactions, account)) return undefined

  return account.balances
    .filter((balance) => !currency || balance.currency === currency)
    .map((balance) => currencyStatement(transactions, account, month, balance))
}
