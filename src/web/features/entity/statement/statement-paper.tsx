import { useId } from 'react'
import { createPortal } from 'react-dom'
import type { Account, Currency } from '@/contract'
import { accountNumberOf, BANK_ADDRESS, BANK_NAME, BIC, sortCodeOf } from '@/domain/banking/account-details'
import type { CurrencyStatement } from '@/domain/banking/statements'
import { Logo } from '@/web/components/logo'
import { formatDate } from '@/web/lib/format'
import { CURRENCY_NAMES, formatAmount } from '@/web/lib/money'

export interface StatementPaperProps {
  account: Account
  /** As the paper says it, e.g. "November 2026". */
  month: string
  issuedAt: string
  statement: CurrencyStatement[]
}

function Heading({ month, issuedAt }: Pick<StatementPaperProps, 'month' | 'issuedAt'>) {
  return (
    <header className="flex items-start justify-between">
      <Logo />
      <div className="text-end">
        <h1 className="text-section font-semibold">Statement</h1>
        <p>{month}</p>
        <p className="text-ink-muted">Issued {formatDate(issuedAt)}</p>
      </div>
    </header>
  )
}

function Holder({ account }: { account: Account }) {
  return (
    <div className="flex items-start justify-between">
      <div>
        <p className="font-semibold">{account.beneficiary}</p>
        <p>{account.name}</p>
      </div>
      <div className="text-end font-mono text-caption">
        <p>{`Sort code ${sortCodeOf(account.iban)} · Account ${accountNumberOf(account.iban)}`}</p>
        <p>{`IBAN ${account.iban}`}</p>
        <p>{`BIC ${BIC}`}</p>
      </div>
    </div>
  )
}

interface BalanceRowProps {
  name: string
  balance: number
  currency: Currency
}

function BalanceRow({ name, balance, currency }: BalanceRowProps) {
  return (
    <tr className="font-medium">
      <th scope="row" colSpan={4}>
        {name}
      </th>
      <td>{formatAmount(balance, currency)}</td>
    </tr>
  )
}

function CurrencyTable({ currency, opening, lines, closing }: CurrencyStatement) {
  const id = useId()

  return (
    <section>
      <h2 id={id} className="mb-1 break-after-avoid text-card-title font-semibold">
        {`${currency} · ${CURRENCY_NAMES[currency]}`}
      </h2>
      <table aria-labelledby={id} className="paper-table">
        <thead>
          <tr>
            <th scope="col" className="w-20">
              Date
            </th>
            <th scope="col">Description</th>
            <th scope="col" className="w-32">
              Reference
            </th>
            <th scope="col" className="w-28">
              Amount
            </th>
            <th scope="col" className="w-28">
              Balance
            </th>
          </tr>
        </thead>
        <tbody>
          <BalanceRow name="Opening balance" balance={opening} currency={currency} />
          {lines.map((line) => (
            <tr key={line.id}>
              <td>{formatDate(line.at)}</td>
              <td>{line.description}</td>
              <td>{line.reference}</td>
              <td>{formatAmount(line.amount, currency)}</td>
              <td>{line.balance !== undefined && formatAmount(line.balance, currency)}</td>
            </tr>
          ))}
          <BalanceRow name="Closing balance" balance={closing} currency={currency} />
        </tbody>
      </table>
    </section>
  )
}

/** The statement on white paper, in both themes, seen only by the printer (canvas NewInvoice's A4 page). */
export function StatementPaper({ account, month, issuedAt, statement }: StatementPaperProps) {
  return createPortal(
    <article aria-label="Statement" className="white-paper print-only flex-col gap-6 text-table">
      <Heading month={month} issuedAt={issuedAt} />
      <Holder account={account} />
      {statement.map((currency) => (
        <CurrencyTable key={currency.currency} {...currency} />
      ))}
      <footer className="border-t border-line pt-2 text-caption text-ink-muted">
        <p>{`${BANK_NAME} · ${BANK_ADDRESS}`}</p>
        <p>Portfolio recreation. All data is fictional.</p>
      </footer>
    </article>,
    document.body,
  )
}
