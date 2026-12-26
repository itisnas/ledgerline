import { Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { AccountHeader } from './account-header'
import { Balances } from './balances'
import { BankDetails, type AccountDetailProps } from './bank-details'
import { Transactions } from './transactions'

/**
 * One account: its balance estimate and actions, each currency's balance, the details payers need, and its ledger
 * (canvas AccountDetail).
 */
export function AccountDetail({ entityId, accountId, detailsTab, onDetailsTab }: AccountDetailProps) {
  return (
    <>
      <Link
        to="/entities/$entityId/accounts"
        params={{ entityId }}
        className="flex items-center gap-1.5 self-start text-table font-medium"
      >
        <ChevronLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
        All accounts
      </Link>
      <AccountHeader entityId={entityId} accountId={accountId} />
      {/* Side by side only where the balances keep their columns, as on the board at 1440px; stacked below that. */}
      <div className="@container">
        <div className="grid grid-cols-1 items-start gap-4 @[68rem]:grid-cols-[minmax(0,1fr)_400px]">
          <Balances entityId={entityId} accountId={accountId} />
          <BankDetails entityId={entityId} accountId={accountId} detailsTab={detailsTab} onDetailsTab={onDetailsTab} />
        </div>
      </div>
      <Transactions entityId={entityId} accountId={accountId} />
    </>
  )
}
