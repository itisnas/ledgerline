import type { Account, Balance, CurrencyStatement, Statement, StatementListing, Transaction } from '@/contract'
import { ukDay } from '@/domain/uk-day'
import { ledgerOf, matchingLines } from './ledger'

/** A moment's month in the UK, e.g. "2026-12", which sorts as text. */
const ukMonth = (at: Date) => ukDay(at).slice(0, 7)

function monthBefore(month: string) {
  const date = new Date(`${month}-01T00:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() - 1)

  return date.toISOString().slice(0, 7)
}

/**
 * The months an account has statements for, the latest first: this one, back to its first transaction's. Nothing says
 * what an account held before its ledger starts, or when it opened.
 */
export function statementsOf(transactions: Transaction[], accountId: string, now: Date): StatementListing[] {
  const firstLine = ledgerOf(transactions, accountId).at(-1)
  const firstMonth = firstLine && ukMonth(new Date(firstLine.at))
  let month = ukMonth(now)
  const statements = [{ month, complete: false }]

  while (firstMonth && month > firstMonth) {
    month = monthBefore(month)
    statements.push({ month, complete: true })
  }

  return statements
}

const total = (lines: Transaction[]) => lines.reduce((sum, line) => sum + line.amount, 0)

/** Each line, the oldest first, with what it left; who paid in is left out. */
function withBalances(lines: Transaction[], opening: number) {
  let balanceAfter = opening

  return lines.map(({ inbound: _payer, ...line }) => {
    balanceAfter += line.amount

    return { ...line, balanceAfter }
  })
}

/** One currency's month, worked back from what the account holds now. */
function currencyStatement(ledger: Transaction[], month: string, { currency, amount }: Balance): CurrencyStatement {
  const monthOf = (line: Transaction) => ukMonth(new Date(line.at))

  const lines = ledger.filter((line) => monthOf(line) === month).toReversed()
  const closing = amount - total(ledger.filter((line) => monthOf(line) > month))
  const opening = closing - total(lines)

  return { currency, opening, lines: withBalances(lines, opening), closing }
}

/**
 * An account's month, in every currency it holds; none for a month it has no statement for. Only money that has moved
 * counts: a pending payment has no line until it is sent.
 */
export function statementOf(
  transactions: Transaction[],
  account: Pick<Account, 'id' | 'balances'>,
  month: string,
  now: Date,
): Statement | undefined {
  const listing = statementsOf(transactions, account.id, now).find((statement) => statement.month === month)
  if (!listing) return undefined

  const currencies = account.balances.map((balance) =>
    currencyStatement(
      matchingLines(transactions, { accountId: account.id, currency: balance.currency }),
      month,
      balance,
    ),
  )

  return { ...listing, currencies }
}
