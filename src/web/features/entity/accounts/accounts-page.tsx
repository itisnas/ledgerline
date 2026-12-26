import { useQuery, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Clock } from 'lucide-react'
import { REQUEST_IBANS } from '@/domain/banking/access'
import { includesText } from '@/domain/includes-text'
import { summaryQuery, entityAccountsQuery } from '@/web/api/entities'
import { Can } from '@/web/components/access'
import { StatusBadge } from '@/web/components/badges'
import { PageHeader } from '@/web/components/page-header'
import { Panel } from '@/web/components/panel'
import { Skeleton } from '@/web/components/skeleton'
import { SearchInput } from '@/web/components/search-input'
import { formatDate, formatDateTime, plural } from '@/web/lib/format'
import { times } from '@/web/lib/utils'
import { AccountCard, AccountCardSkeleton } from '../account-card'
import { TotalEstimate } from '../total-estimate'
import { ibanRequestsQuery } from '../api'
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

function PendingCard({ entityId, index }: { entityId: string; index: number }) {
  const { data: requests } = useSuspenseQuery(ibanRequestsQuery(entityId))
  const request = requests.at(index)
  if (!request) throw new Error(`The summary counts more requests than ${entityId} has`)

  return (
    <article aria-label={`${request.name}, pending`} className="flex min-h-59 flex-col gap-2.5 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-card-title font-semibold text-ink-muted">{request.name}</h3>
        <StatusBadge status="Pending" />
      </div>
      <p className="text-table text-ink-muted">
        Virtual IBAN requested by {request.requestedBy} on {formatDate(request.requestedAt)}. Compliance usually reviews
        requests within one working day.
      </p>
      <p className="mt-auto flex items-center gap-1.5 text-caption text-ink-muted">
        <Clock aria-hidden="true" className="size-3.5" />
        Requested {formatDateTime(request.requestedAt)} · in review
      </p>
    </article>
  )
}

function PendingCardSkeleton() {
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
      <span>{`${plural(summary.accounts, 'account')} · ${plural(summary.ibanRequests, 'request')} in review`}</span>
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
              skeleton={<PendingCardSkeleton />}
              what="this request"
              onRetry={reset}
            >
              <PendingCard entityId={entityId} index={index} />
            </Panel>
          ))}
        </div>
      </div>
    </>
  )
}

type AccountsPageProps = {
  entityId: string
  /** The search, as the address holds it. */
  typed: string
  onType: (typed: string) => void
}

/** Every account of the entity, findable by name or IBAN, and the ones asked for still in review (canvas Accounts). */
export function AccountsPage({ entityId, typed, onType }: AccountsPageProps) {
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
      <Counts entityId={entityId} />
      <AccountsGrid entityId={entityId} typed={typed.trim()} />
    </>
  )
}
