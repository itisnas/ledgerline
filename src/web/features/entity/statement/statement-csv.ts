import type { CurrencyStatement } from '@/contract'
import { csvOf } from '@/web/lib/csv'
import { BALANCE_HEADER, balanceCells, lineCells } from '../transactions/ledger-rows'

/** The statement as CSV, in Export CSV's columns: each currency's lines between its opening and closing balances. */
export function statementCsv(currencies: CurrencyStatement[], account: string) {
  const rows = currencies.flatMap(({ currency, opening, lines, closing }) => [
    balanceCells('Opening balance', account, opening, currency),
    ...lines.map((line) => lineCells({ ...line, account, balance: line.balanceAfter }, true)),
    balanceCells('Closing balance', account, closing, currency),
  ])

  return csvOf([BALANCE_HEADER, ...rows])
}
