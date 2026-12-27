import type { Currency } from '@/contract'
import type { CurrencyStatement } from '@/domain/banking/statements'
import { csvOf } from '@/web/lib/csv'
import { BALANCE_HEADER, balanceCells, lineCells } from '../transactions/ledger-rows'

/** The statement as CSV, in Export CSV's columns: each currency's lines between its opening and closing balances. */
export function statementCsv(statement: CurrencyStatement[], account: string) {
  const rows = statement.flatMap(({ currency, opening, lines, closing }) => [
    balanceCells('Opening balance', account, opening, currency),
    ...lines.map((line) => lineCells({ ...line, account }, true)),
    balanceCells('Closing balance', account, closing, currency),
  ])

  return csvOf([BALANCE_HEADER, ...rows])
}

type FileParts = { account: string; month: string; currency?: Currency; soFar: boolean }

/** The file's name, e.g. "statement-vendors-2026-11.csv"; a part of a month, or of an account, says so. */
export function statementFileName({ account, month, currency, soFar }: FileParts) {
  const name = account.toLowerCase().replaceAll(/[^\p{L}\p{N}]+/gu, '-')
  const parts = ['statement', name, month, currency?.toLowerCase(), soFar && 'so-far']

  return `${parts.filter(Boolean).join('-')}.csv`
}
