import type { ReactNode } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { Currency, type Account, type Balance, type SampleAccount } from '@/contract'
import { accountNumberOf, BIC, sortCodeOf } from '@/domain/banking/account-details'
import { balanceEstimate } from '@/domain/banking/balances'
import { entityAccountsQuery } from '@/web/api/entities'
import { Tag } from '@/web/components/badges'
import { CopyField } from '@/web/components/copy-field'
import { Skeleton } from '@/web/components/skeleton'
import { currencyCount, maskedIban } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'
import { cn, times } from '@/web/lib/utils'
import { bandOf } from './account-bands'

interface DetailProps {
  label: string
  /** What the copy button says it copies, e.g. "Vendors account number". */
  copies: string
  value: string
  shown?: string
}

function Detail({ label, copies, value, shown }: DetailProps) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="over-label">{label}</span>
      <CopyField label={copies} value={value} shown={shown} />
    </div>
  )
}

interface CardFrameProps {
  /** The account's id, which its heading's is made from. */
  accountId: string
  index: number
  name: ReactNode
  /** Beside the name, e.g. how many currencies it holds. */
  aside: ReactNode
  balances: Balance[]
  display: Currency
  /** Muted, as sample data is. */
  muted?: boolean
  /** Its details, under the line. */
  children: ReactNode
}

/** What a live and a sample account's cards share: the name in its colour, then the balance estimate. */
function CardFrame({ accountId, index, name, aside, balances, display, muted, children }: CardFrameProps) {
  const id = `account-${accountId}`

  return (
    <article aria-labelledby={id} className={cn('flex flex-col gap-3 p-4', muted && 'text-ink-muted')}>
      <div className="flex min-h-6 items-center justify-between">
        <h3 id={id} className="flex items-center gap-2 text-card-title font-semibold">
          <span aria-hidden="true" className={`account-band ${bandOf(index)}`} />
          {name}
        </h3>
        {aside}
      </div>
      <div className="flex flex-col">
        <span className="text-caption font-medium text-ink-muted">Balance estimate</span>
        <span className="balance-figure">
          <span>{formatAmount(balanceEstimate(balances, display), display)}</span>{' '}
          <span className="text-body font-medium text-ink-muted">{display}</span>
        </span>
      </div>
      <hr className="border-line" />
      {children}
    </article>
  )
}

interface AccountCardContentProps {
  account: Account
  index: number
  display: Currency
}

/** An account as its card draws it, with nothing fetched; `index` is its place in the list, which gives its colour. */
export function AccountCardContent({ account, index, display }: AccountCardContentProps) {
  const name = (
    <Link
      to="/entities/$entityId/accounts/$accountId"
      params={{ entityId: account.entityId, accountId: account.id }}
      className="hover:underline"
    >
      {account.name}
    </Link>
  )

  return (
    <CardFrame
      accountId={account.id}
      index={index}
      name={name}
      aside={<span className="count-chip">{currencyCount(account.balances.length)}</span>}
      balances={account.balances}
      display={display}
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5">
        <Detail label="IBAN" copies={`${account.name} IBAN`} value={account.iban} shown={maskedIban(account.iban)} />
        <Detail label="Account no." copies={`${account.name} account number`} value={accountNumberOf(account.iban)} />
        <Detail label="SWIFT/BIC" copies={`${account.name} SWIFT/BIC`} value={BIC} />
        <Detail label="Sort code" copies={`${account.name} sort code`} value={sortCodeOf(account.iban)} />
      </div>
    </CardFrame>
  )
}

interface SampleAccountCardProps {
  account: SampleAccount
  index: number
  display: Currency
}

/** A preview's account: no page to open and no bank details, real or fake (canvas EntityMu). */
export function SampleAccountCard({ account, index, display }: SampleAccountCardProps) {
  return (
    <CardFrame
      accountId={account.id}
      index={index}
      name={account.name}
      aside={<Tag>Sample</Tag>}
      balances={account.balances}
      display={display}
      muted
    >
      {/* As tall as a live card's details, so the two stand the same height. */}
      <p className="flex h-20.5 items-center gap-2.5 rounded-lg border border-dashed border-control p-3 text-table text-ink-muted">
        <Lock aria-hidden="true" className="size-4.5 shrink-0" />
        Your IBAN is issued when you’re live.
      </p>
    </CardFrame>
  )
}

interface CardProps {
  index: number
  entityId: string
  display: Currency
}

/** One of the entity's accounts, by its place in the list, so its frame can stand before the accounts arrive. */
export function AccountCard({ index, entityId, display }: CardProps) {
  const { data: accounts } = useSuspenseQuery(entityAccountsQuery(entityId))
  const account: Account | undefined = accounts[index]
  if (!account) throw new Error(`The summary counts more accounts than ${entityId} has`)

  return <AccountCardContent account={account} index={index} display={display} />
}

export function AccountCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3 p-4">
      <div className="flex h-6 items-center justify-between">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-6 w-22 rounded-full" />
      </div>
      <div className="flex flex-col">
        <span className="flex h-4 items-center">
          <Skeleton className="h-2.5 w-24" />
        </span>
        <span className="flex h-8 items-center">
          <Skeleton className="h-5 w-44" />
        </span>
      </div>
      <hr className="border-line" />
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5">
        {times(4).map((detail) => (
          <div key={detail} className="flex flex-col gap-0.5">
            <span className="flex h-4 items-center">
              <Skeleton className="h-2 w-14" />
            </span>
            <span className="flex h-4.5 items-center">
              <Skeleton className="h-3 w-28" />
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
