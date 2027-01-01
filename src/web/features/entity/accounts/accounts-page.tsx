import { useQuery, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Clock } from 'lucide-react'
import { isInPreview } from '@/domain/onboarding/applications'
import { REQUEST_IBANS } from '@/domain/banking/access'
import { inReview } from '@/domain/banking/requests'
import { includesText } from '@/domain/includes-text'
import { entitiesQuery, summaryQuery, entityAccountsQuery } from '@/web/api/entities'
import { Can } from '@/web/components/access'
import { StatusBadge } from '@/web/components/badges'
import { PageHeader } from '@/web/components/page-header'
import { Panel } from '@/web/components/panel'
import { Skeleton } from '@/web/components/skeleton'
import { SearchInput } from '@/web/components/search-input'
import { formatDate, formatDateTime, plural } from '@/web/lib/format'
import { times } from '@/web/lib/utils'
import { AccountCard, AccountCardSkeleton, SampleAccountCard } from '../account-card'
import { Total, TotalEstimate } from '../total-estimate'
import { ibanRequestsQuery, previewQuery } from '../api'
import { STATUS_LABEL } from '@/web/lib/status'
import { RequestIban } from './request-iban'

const withoutSpaces = (text: string) => text.replace(/\s/g, '')

/** Whether what was typed is in the name or the IBAN, spaces and case aside, so "7892 56" finds "…7892 56". */
const matches = (typed: string, ...texts: string[]) =>
  texts.some((text) => includesText(withoutSpaces(text), withoutSpaces(typed)))

/**
 * The places, in the list, of what matches. Until the list arrives, every place the summary counts, so each card's
 * frame stands from the first paint.
 */
function placesOf<Item>(items: Item[] | undefined, count: number, isMatch: (item: Item) => boolean) {
  if (!items) return times(count)

  return items.flatMap((item, index) => (isMatch(item) ? [index] : []))
}

/** An account asked for: with compliance, or rejected with their reason. */
function RequestCard({ entityId, index }: { entityId: string; index: number }) {
  const { data: requests } = useSuspenseQuery(ibanRequestsQuery(entityId))
  const request = requests.at(index)
  if (!request) throw new Error(`The summary counts more requests than ${entityId} has`)

  const { name, status, requestedBy, requestedAt, rejectionReason } = request

  return (
    <article
      aria-label={`${name}, ${STATUS_LABEL[status].toLowerCase()}`}
      className="flex min-h-59 flex-col gap-2.5 p-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-card-title font-semibold text-ink-muted">{name}</h3>
        <StatusBadge status={STATUS_LABEL[status]} />
      </div>
      <p className="text-table text-ink-muted">
        Virtual IBAN requested by {requestedBy.name} on {formatDate(requestedAt)}.
        {inReview(request) && ' Compliance usually reviews requests within one working day.'}
      </p>
      {rejectionReason && <p className="text-table wrap-break-word">Compliance’s reason: {rejectionReason}</p>}
      <p className="mt-auto flex items-center gap-1.5 text-caption text-ink-muted">
        <Clock aria-hidden="true" className="size-3.5" />
        Requested {formatDateTime(requestedAt)}
        {inReview(request) && ' · in review'}
      </p>
    </article>
  )
}

function RequestCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex min-h-59 flex-col gap-2.5 p-4">
      <div className="flex h-6 items-center justify-between">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-5.5 w-18 rounded-full" />
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-3/4" />
    </div>
  )
}

/** "3 accounts · 1 request in review": from the summary, so it's right in the first frame. */
function Counts({ entityId }: { entityId: string }) {
  const { data: summary } = useSuspenseQuery(summaryQuery(entityId))

  return (
    <div className="flex items-center gap-4 text-table text-ink-muted">
      <span>{`${plural(summary.accounts, 'account')} · ${plural(summary.ibanRequestsInReview, 'request')} in review`}</span>
      <span aria-hidden="true">·</span>
      <span>
        Total balance estimate <TotalEstimate entityId={entityId} display="GBP" />
      </span>
    </div>
  )
}

/** What a search found, said aloud; and when it found nothing, shown too. */
function SearchResult({ typed, found }: { typed: string; found: number }) {
  if (!typed) return null
  if (found === 0) {
    return (
      <p role="status" className="text-table text-ink-muted">
        No accounts match “{typed}”.
      </p>
    )
  }

  return (
    <p role="status" className="sr-only">
      {`${found} ${found === 1 ? 'match' : 'matches'}`}
    </p>
  )
}

function AccountsGrid({ entityId, typed }: { entityId: string; typed: string }) {
  const { reset } = useQueryErrorResetBoundary()
  const { data: summary } = useSuspenseQuery(summaryQuery(entityId))
  const { data: accounts } = useQuery(entityAccountsQuery(entityId))
  const { data: requests } = useQuery(ibanRequestsQuery(entityId))

  const accountPlaces = placesOf(accounts, summary.accounts, (account) => matches(typed, account.name, account.iban))
  const requestPlaces = placesOf(requests, summary.ibanRequests, (request) => matches(typed, request.name))

  return (
    <>
      <SearchResult typed={typed} found={accountPlaces.length + requestPlaces.length} />
      {/* The board has no heading over the grid; the cards' h3s need one above them. */}
      <h2 className="sr-only">Your accounts</h2>
      <div className="@container">
        <div className="account-grid">
          {accountPlaces.map((index, position) => (
            <Panel
              key={`account-${index}`}
              label={`Account ${position + 1} of ${accountPlaces.length}`}
              className="transition-transform duration-150 hover:-translate-y-px"
              skeleton={<AccountCardSkeleton />}
              what="this account"
              onRetry={reset}
            >
              <AccountCard index={index} entityId={entityId} display="GBP" />
            </Panel>
          ))}
          {requestPlaces.map((index, position) => (
            <Panel
              key={`request-${index}`}
              label={`Account request ${position + 1} of ${requestPlaces.length}`}
              className="pending-card"
              skeleton={<RequestCardSkeleton />}
              what="this request"
              onRetry={reset}
            >
              <RequestCard entityId={entityId} index={index} />
            </Panel>
          ))}
        </div>
      </div>
    </>
  )
}

/** A preview's sample accounts, findable by name; it has no IBANs to search (spec: preview mode). */
function SampleAccounts({ entityId, typed }: { entityId: string; typed: string }) {
  const { data: preview } = useSuspenseQuery(previewQuery(entityId))
  const places = placesOf(preview.accounts, preview.accounts.length, (account) => matches(typed, account.name))

  return (
    <>
      <div className="flex items-center gap-4 text-table text-ink-muted">
        <span>{plural(preview.accounts.length, 'sample account')}</span>
        <span aria-hidden="true">·</span>
        <span>
          Total balance estimate <Total accounts={preview.accounts} display="GBP" />
        </span>
      </div>
      <SearchResult typed={typed} found={places.length} />
      <h2 className="sr-only">Your accounts</h2>
      <div className="@container">
        <div className="account-grid">
          {places.map((index) => (
            <div key={index} className="card">
              <SampleAccountCard account={preview.accounts[index]} index={index} display="GBP" />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

interface AccountsPageProps {
  entityId: string
  /** The search, as the address holds it. */
  typed: string
  onType: (typed: string) => void
}

/** Every account of the entity, findable by name or IBAN, and the ones asked for that haven't opened (canvas Accounts). */
export function AccountsPage({ entityId, typed, onType }: AccountsPageProps) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const inPreview = entities.some((entity) => entity.id === entityId && isInPreview(entity))
  const search = typed.trim()

  return (
    <>
      <PageHeader
        title="Accounts"
        actions={
          <div className="flex items-center gap-2">
            <SearchInput
              aria-label="Search accounts or IBANs"
              placeholder="Search accounts or IBANs"
              className="w-65"
              value={typed}
              onChange={(event) => onType(event.target.value)}
            />
            <Can do={REQUEST_IBANS}>
              <RequestIban entityId={entityId} />
            </Can>
          </div>
        }
      />
      {inPreview ? (
        <SampleAccounts entityId={entityId} typed={search} />
      ) : (
        <>
          <Counts entityId={entityId} />
          <AccountsGrid entityId={entityId} typed={search} />
        </>
      )}
    </>
  )
}
