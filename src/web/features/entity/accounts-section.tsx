import { useQuery, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Currency, type Account } from '@/contract'
import { accountNumberOf, BIC, sortCodeOf } from '@/domain/banking/account-details'
import { balanceEstimate } from '@/domain/banking/balances'
import { entityAccountsQuery } from '@/web/api/entities'
import { buttonVariants } from '@/web/components/button-variants'
import { CopyField } from '@/web/components/copy-field'
import { CurrencyFlag } from '@/web/components/money'
import { Panel, Skeleton } from '@/web/components/panel'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'
import { currencyCount, maskedIban } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'
import { times } from '@/web/lib/utils'

/** Each account's colour, in the order they opened (canvas `.acct.b1`…`.b4`). */
const BANDS = ['bg-band-1', 'bg-band-2', 'bg-band-3', 'bg-band-4']

type DetailProps = {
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

type AccountCardContentProps = { account: Account; index: number; display: Currency }

/** An account as its card draws it, with nothing fetched; `index` is its place in the list, which gives its colour. */
export function AccountCardContent({ account, index, display }: AccountCardContentProps) {
  const id = `account-${account.id}`

  return (
    <article aria-labelledby={id} className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h3 id={id} className="flex items-center gap-2 text-card-title font-semibold">
          <span aria-hidden="true" className={`account-band ${BANDS[index % BANDS.length]}`} />
          <Link
            to="/entities/$entityId/accounts/$accountId"
            params={{ entityId: account.entityId, accountId: account.id }}
            className="hover:underline"
          >
            {account.name}
          </Link>
        </h3>
        <span className="count-chip">{currencyCount(account.balances.length)}</span>
      </div>
      <div className="flex flex-col">
        <span className="text-caption font-medium text-ink-muted">Balance estimate</span>
        <span className="balance-figure">
          <span>{formatAmount(balanceEstimate(account.balances, display), display)}</span>{' '}
          <span className="text-body font-medium text-ink-muted">{display}</span>
        </span>
      </div>
      <hr className="border-line" />
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5">
        <Detail label="IBAN" copies={`${account.name} IBAN`} value={account.iban} shown={maskedIban(account.iban)} />
        <Detail label="Account no." copies={`${account.name} account number`} value={accountNumberOf(account.iban)} />
        <Detail label="SWIFT/BIC" copies={`${account.name} SWIFT/BIC`} value={BIC} />
        <Detail label="Sort code" copies={`${account.name} sort code`} value={sortCodeOf(account.iban)} />
      </div>
    </article>
  )
}

type CardProps = { index: number; entityId: string; display: Currency }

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

const TotalSkeleton = () => <Skeleton className="inline-block h-2.5 w-24 align-middle" />

/** The total across accounts, in the chosen currency; a bar of its width while the accounts load. */
export function TotalEstimate({ entityId, display }: { entityId: string; display: Currency }) {
  const { data: accounts } = useQuery(entityAccountsQuery(entityId))
  if (!accounts) return <TotalSkeleton />

  const total = balanceEstimate(
    accounts.flatMap((account) => account.balances),
    display,
  )

  return <span className="font-medium text-ink tabular-nums">{`${formatAmount(total, display)} ${display}`}</span>
}

function DisplayCurrency({ value, onChange }: { value: Currency; onChange: (currency: Currency) => void }) {
  const named = (currency: Currency) => (
    <span className="flex items-center gap-1.5">
      <CurrencyFlag currency={currency} />
      {currency}
    </span>
  )

  return (
    <div className="flex items-center gap-3">
      <span id="display-currency" className="text-table text-ink-muted">
        Display total estimated balance in
      </span>
      <Select
        items={Currency.options.map((currency) => ({ value: currency, label: currency }))}
        value={value}
        onValueChange={(currency) => currency && onChange(Currency.parse(currency))}
      >
        <SelectTrigger size="sm" aria-labelledby="display-currency">
          <SelectValue>{(currency: Currency) => named(currency)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {Currency.options.map((currency) => (
            <SelectItem key={currency} value={currency}>
              {named(currency)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

type AccountsSectionProps = {
  entityId: string
  /** How many accounts there are, so a card frame stands for each before they arrive. */
  count: number
  /** Every card in its skeleton, with nothing asked for: the page itself is still loading. */
  loading?: boolean
}

/** "Your accounts": a card per account, its balances estimated in one currency at mid rates (canvas EntityDash). */
export function AccountsSection({ entityId, count, loading = false }: AccountsSectionProps) {
  const { reset } = useQueryErrorResetBoundary()
  const [display, setDisplay] = useState<Currency>('GBP')

  return (
    <section aria-labelledby="your-accounts" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <h2 id="your-accounts" className="text-section font-semibold">
            Your accounts
          </h2>
          <span className="text-caption text-ink-muted">
            Total balance estimate{' '}
            {loading ? <TotalSkeleton /> : <TotalEstimate entityId={entityId} display={display} />}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <DisplayCurrency value={display} onChange={setDisplay} />
          <Link
            to="/entities/$entityId/accounts"
            params={{ entityId }}
            className={buttonVariants({ variant: 'tertiary' })}
          >
            View all
          </Link>
        </div>
      </div>
      <div className="@container">
        <div className="account-grid">
          {/* One card per account the summary counts, so the row stands at its size before the accounts arrive. */}
          {times(count).map((index) => (
            <Panel
              key={index}
              label={`Account ${index + 1} of ${count}`}
              className="transition-transform duration-150 hover:-translate-y-px"
              loading={loading}
              skeleton={<AccountCardSkeleton />}
              what="this account"
              onRetry={reset}
            >
              <AccountCard index={index} entityId={entityId} display={display} />
            </Panel>
          ))}
        </div>
      </div>
    </section>
  )
}
