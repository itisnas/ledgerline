import { ArrowLeftRight, ArrowUpDown, ArrowUpRight, Download } from 'lucide-react'
import { BOOK_TRADES, EXPORT, MAKE_PAYMENTS } from '@/domain/banking/access'
import { balanceEstimate } from '@/domain/banking/balances'
import { Can, Refused } from '@/web/components/access'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { ButtonLink } from '@/web/components/button-link'
import { currencyCount, formatTime } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'
import { useToggle } from '@/web/lib/use-toggle'
import { TransferDialog } from '../transfer/transfer-dialog'
import { useAccount, useEntityStatus, type AccountProps } from './use-account'

// Below 1280px the actions stack under the balance; phones give Send payment its own row and every button a 44px target.
function HeaderActions({ entityId, accountId }: AccountProps) {
  const [transferring, transferDialog] = useToggle()

  return (
    <div className="flex flex-none flex-wrap gap-2 max-sm:w-full">
      <Can do={MAKE_PAYMENTS}>
        <ButtonLink
          variant="primary"
          to="/entities/$entityId/payments/new"
          params={{ entityId }}
          className="max-sm:h-11 max-sm:w-full"
        >
          <ArrowUpRight aria-hidden="true" className="size-4" />
          Send payment
        </ButtonLink>
      </Can>
      <Can do={MAKE_PAYMENTS}>
        <Button variant="secondary" onClick={transferDialog.on} className="max-sm:h-11 max-sm:flex-1">
          <ArrowUpDown aria-hidden="true" className="size-4" />
          Transfer
        </Button>
        <TransferDialog
          entityId={entityId}
          accountId={accountId}
          open={transferring}
          onOpenChange={transferDialog.set}
        />
      </Can>
      <Can do={BOOK_TRADES}>
        <ButtonLink
          variant="secondary"
          to="/entities/$entityId/trades/new"
          params={{ entityId }}
          className="max-sm:h-11 max-sm:flex-1"
        >
          <ArrowLeftRight aria-hidden="true" className="size-4" />
          Convert
        </ButtonLink>
      </Can>
      <Can do={EXPORT}>
        <Refused reason="Statements are coming soon.">
          <Button variant="secondary" size="icon" aria-label="Download statement" className="max-sm:size-11">
            <Download aria-hidden="true" className="size-4" />
          </Button>
        </Refused>
      </Can>
    </div>
  )
}

/** The account card at full width: its name, what it's worth in pounds, and what you can do with it. */
export function AccountHeader({ entityId, accountId }: AccountProps) {
  const { account, updatedAt } = useAccount({ entityId, accountId })
  const status = useEntityStatus(entityId)
  const estimate = balanceEstimate(account.balances, 'GBP')

  return (
    <section
      aria-labelledby="account-title"
      className="card flex flex-col items-start gap-4 px-6 py-5 xl:flex-row xl:items-center xl:gap-8"
    >
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="flex items-center gap-2.5">
          <h1 id="account-title" className="text-section font-semibold">
            {account.name}
          </h1>
          <span className="count-chip">{currencyCount(account.balances.length)}</span>
          <StatusBadge status={status} />
        </div>
        <span className="text-caption font-medium text-ink-muted">Balance estimate</span>
        <span className="font-serif text-display font-semibold whitespace-nowrap">
          {formatAmount(estimate, 'GBP')} <span className="font-sans text-base font-medium text-ink-muted">GBP</span>
        </span>
        <span className="text-caption text-ink-muted">
          Estimated at today’s mid rates. Nothing converts automatically. Last updated {formatTime(updatedAt)}.
        </span>
      </div>
      <HeaderActions entityId={entityId} accountId={accountId} />
    </section>
  )
}
