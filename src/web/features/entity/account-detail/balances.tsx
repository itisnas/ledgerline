import type { Balance } from '@/contract'
import { BOOK_TRADES } from '@/domain/banking/access'
import { leftAfterPending } from '@/domain/banking/balances'
import { Can } from '@/web/components/access'
import { ButtonLink } from '@/web/components/button-link'
import { CurrencyFlag } from '@/web/components/money'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/web/components/table'
import { CURRENCY_NAMES, formatAmount } from '@/web/lib/money'
import { useAccount, type AccountProps } from './use-account'

function BalanceRow({ entityId, balance }: { entityId: string; balance: Balance }) {
  const pending = balance.pending ?? 0

  return (
    <TableRow>
      <TableHead scope="row" className="h-11 text-ink">
        <span className="flex items-center gap-2.5">
          <CurrencyFlag currency={balance.currency} className="size-5" />
          <span className="flex flex-col leading-4 text-table font-medium">
            {balance.currency}
            <span className="text-caption font-normal text-ink-muted">{CURRENCY_NAMES[balance.currency]}</span>
          </span>
        </span>
      </TableHead>
      <TableCell className="text-end tabular-nums">{formatAmount(balance.amount, balance.currency)}</TableCell>
      <TableCell className="text-end text-ink-muted tabular-nums">{formatAmount(-pending, balance.currency)}</TableCell>
      <TableCell className="text-end font-medium tabular-nums">
        {formatAmount(leftAfterPending(balance), balance.currency)}
      </TableCell>
      <TableCell className="text-end">
        <Can do={BOOK_TRADES}>
          <ButtonLink
            variant="tertiary"
            size="sm"
            aria-label={`Convert ${balance.currency}`}
            to="/entities/$entityId/trades/new"
            params={{ entityId }}
          >
            Convert
          </ButtonLink>
        </Can>
      </TableCell>
    </TableRow>
  )
}

const BALANCES = 'Balances'

export function Balances({ entityId, accountId }: AccountProps) {
  const { account } = useAccount({ entityId, accountId })

  return (
    <section aria-labelledby="balances-title" className="card overflow-hidden">
      <div className="card-header">
        <h2 id="balances-title" className="text-card-title font-semibold">
          {BALANCES}
        </h2>
        <span className="text-caption text-ink-muted">Pending = payments approved but not yet sent</span>
      </div>
      <Table label={BALANCES} className="min-w-168 table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Currency</TableHead>
            <TableHead className="w-36 text-end">Available</TableHead>
            <TableHead className="w-29 text-end">Pending</TableHead>
            <TableHead className="w-36 text-end">Total</TableHead>
            <TableHead className="w-25">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {account.balances.map((balance) => (
            <BalanceRow key={balance.currency} entityId={entityId} balance={balance} />
          ))}
        </TableBody>
      </Table>
    </section>
  )
}
