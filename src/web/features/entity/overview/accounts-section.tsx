import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import { Currency, type SampleAccount } from '@/contract'
import { buttonVariants } from '@/web/components/button-variants'
import { CurrencyFlag } from '@/web/components/money'
import { Panel } from '@/web/components/panel'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'
import { times } from '@/web/lib/utils'
import { AccountCard, AccountCardSkeleton, SampleAccountCard } from '../account-card'
import { Total, TotalEstimate, TotalSkeleton } from '../total-estimate'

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

interface SectionFrameProps {
  entityId: string
  display: Currency
  onDisplay: (currency: Currency) => void
  total: ReactNode
  /** The cards. */
  children: ReactNode
}

/** "Your accounts" over its cards: the total estimate, the currency it's in, and a way to them all. */
function SectionFrame({ entityId, display, onDisplay, total, children }: SectionFrameProps) {
  return (
    <section aria-labelledby="your-accounts" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <h2 id="your-accounts" className="text-section font-semibold">
            Your accounts
          </h2>
          <span className="text-caption text-ink-muted">Total balance estimate {total}</span>
        </div>
        <div className="flex items-center gap-3">
          <DisplayCurrency value={display} onChange={onDisplay} />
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
        <div className="account-grid">{children}</div>
      </div>
    </section>
  )
}

interface AccountsSectionProps {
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
    <SectionFrame
      entityId={entityId}
      display={display}
      onDisplay={setDisplay}
      total={loading ? <TotalSkeleton /> : <TotalEstimate entityId={entityId} display={display} />}
    >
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
    </SectionFrame>
  )
}

/** Accounts a preview shows, so its skeletons stand in their places. */
const SAMPLE_ACCOUNTS = 2

/** The same for a preview's sample accounts, each in its skeleton until they're known. */
export function SampleAccountsSection({ entityId, accounts }: { entityId: string; accounts?: SampleAccount[] }) {
  const [display, setDisplay] = useState<Currency>('GBP')

  return (
    <SectionFrame
      entityId={entityId}
      display={display}
      onDisplay={setDisplay}
      total={accounts ? <Total accounts={accounts} display={display} /> : <TotalSkeleton />}
    >
      {times(accounts?.length ?? SAMPLE_ACCOUNTS).map((index) => (
        <div key={index} className="card">
          {accounts ? (
            <SampleAccountCard account={accounts[index]} index={index} display={display} />
          ) : (
            <AccountCardSkeleton />
          )}
        </div>
      ))}
    </SectionFrame>
  )
}
