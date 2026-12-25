import { useQuery, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { CalendarDays, Download } from 'lucide-react'
import { AuditAction, type AuditEntry } from '@/contract'
import { meQuery } from '@/web/api/session'
import { ToneBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { DataTable, type DataColumn } from '@/web/components/data-table'
import { PageHeader } from '@/web/components/page-header'
import { Panel, PanelEmpty, Skeleton } from '@/web/components/panel'
import { SearchInput } from '@/web/components/search-input'
import type { Tone } from '@/web/lib/status'
import { formatLogTime } from '@/web/lib/format'
import { auditQuery } from '../api'
import { ChoiceMenu } from '../choice-menu'
import { ReviewerAvatar } from '../reviewer-avatar'
import { downloadCsv } from './audit-csv'
import { AuditWithin, DEFAULT_WITHIN, pageOf, PAGE_SIZE, shownOf, type AuditSearch } from './audit-search'

type AuditPageProps = {
  search: AuditSearch
  onSearch: (search: AuditSearch) => void
}

const ACTION_TONE: Record<AuditAction, Tone> = {
  Submitted: 'info',
  Claimed: 'neutral',
  Assigned: 'neutral',
  'Field verified': 'success',
  'Field flagged': 'danger',
  'Hit resolved': 'success',
  'Risk overridden': 'neutral',
  'Information requested': 'warning',
  'Client resubmitted': 'info',
  Approved: 'success',
  Rejected: 'danger',
}

const ALL = 'all'
const ANYONE = 'anyone'

const ACTION_CHOICES = [
  { value: ALL, label: 'all' },
  ...AuditAction.options.map((action) => ({ value: action, label: action })),
]

const WITHIN_LABEL: Record<AuditWithin, string> = { '7': 'last 7 days', '30': 'last 30 days', all: 'all time' }

const WITHIN_CHOICES = AuditWithin.options.map((within) => ({ value: within, label: WITHIN_LABEL[within] }))

/** Everyone who has acted in the log, by name. */
const whoChoices = (entries: AuditEntry[]) => [
  { value: ANYONE, label: 'anyone' },
  ...[...new Set(entries.map((entry) => entry.by))].sort().map((name) => ({ value: name, label: name })),
]

/** The status line: which entries the page shows, of those the filters leave (canvas CmpAudit). */
function shownRange(page: number, total: number) {
  if (!total) return 'No entries'

  const first = (page - 1) * PAGE_SIZE + 1

  return `${first}–${Math.min(page * PAGE_SIZE, total)} of ${total} entries`
}

function columnsFor(you: string): DataColumn<AuditEntry>[] {
  return [
    {
      id: 'when',
      header: 'When',
      width: 140,
      sortBy: (entry) => entry.at,
      descendingFirst: true,
      cell: (entry) => <span className="tabular-nums">{formatLogTime(entry.at)}</span>,
    },
    {
      id: 'who',
      header: 'Who',
      width: 160,
      cell: (entry) => (
        <span className="flex items-center gap-2">
          <ReviewerAvatar reviewer={entry.by} you={you} />
          <span className="truncate">{entry.by}</span>
        </span>
      ),
    },
    {
      id: 'action',
      header: 'Action',
      width: 188,
      cell: (entry) => <ToneBadge tone={ACTION_TONE[entry.action]}>{entry.action}</ToneBadge>,
    },
    {
      id: 'application',
      header: 'Application',
      width: 180,
      // Every column and the detail's 232px need 900px; a narrower card lets the application go first.
      className: '@max-[900px]:hidden',
      cell: (entry) => entry.entityName,
    },
    {
      id: 'detail',
      header: 'Detail',
      cell: (entry) => <span className="block truncate text-ink-muted">{entry.detail}</span>,
    },
  ]
}

function TableSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex h-9 items-center border-b border-line ps-2.5">
        <Skeleton className="h-2.5 w-20" />
      </div>
      {/* A page of rows, each 36px and its border, as the table draws them. */}
      {Array.from({ length: PAGE_SIZE }, (_, row) => (
        <div key={row} className="flex h-[37px] items-center gap-6 border-b border-line ps-2.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-40" />
        </div>
      ))}
    </div>
  )
}

function AuditTable({ search }: { search: AuditSearch }) {
  const { data: entries } = useSuspenseQuery(auditQuery())
  const { data: me } = useSuspenseQuery(meQuery())
  const shown = shownOf(entries, search)

  if (!shown.length) return <PanelEmpty title="No entries match." />

  return (
    <DataTable
      label="Audit log"
      rows={shown}
      columns={columnsFor(me.name)}
      initialSort={{ column: 'when', descending: true }}
      // Without Application, the fixed columns and a 200px detail need 688px; narrower, the table scrolls sideways.
      minWidth={688}
      page={{ index: pageOf(search, shown.length) - 1, size: PAGE_SIZE }}
    />
  )
}

/** Every action in the console, newest first, append-only (canvas CmpAudit). */
export function AuditPage({ search, onSearch }: AuditPageProps) {
  const { reset } = useQueryErrorResetBoundary()
  const { data: entries } = useQuery(auditQuery())
  const shown = entries && shownOf(entries, search)
  const page = pageOf(search, shown?.length ?? 0)
  const pages = Math.ceil((shown?.length ?? 0) / PAGE_SIZE)

  // A new filter starts from the first page of what it leaves.
  const filter = (change: AuditSearch) => onSearch({ ...search, ...change, page: undefined })

  return (
    <>
      <PageHeader
        title="Audit log"
        subtitle="Every action in the console, newest first. Append-only: nothing here can be edited or deleted."
        actions={
          <Button variant="secondary" disabled={!shown?.length} onClick={() => shown && downloadCsv(shown)}>
            <Download aria-hidden="true" className="size-3.5" />
            Export CSV
          </Button>
        }
      />
      <div role="group" aria-label="Filters" className="flex flex-wrap items-center gap-2">
        <SearchInput
          aria-label="Search by application or detail"
          placeholder="Search by application or detail"
          className="w-70"
          value={search.q ?? ''}
          onChange={(event) => filter({ q: event.target.value || undefined })}
        />
        <ChoiceMenu
          name="Action"
          value={search.action ?? ALL}
          choices={ACTION_CHOICES}
          onChoose={(action) => filter({ action: AuditAction.safeParse(action).data })}
        />
        <ChoiceMenu
          name="Who"
          value={search.who ?? ANYONE}
          choices={whoChoices(entries ?? [])}
          onChoose={(who) => filter({ who: who === ANYONE ? undefined : who })}
        />
        <ChoiceMenu
          icon={CalendarDays}
          value={search.within ?? DEFAULT_WITHIN}
          choices={WITHIN_CHOICES}
          onChoose={(within) => filter({ within: AuditWithin.parse(within) })}
        />
        {/* A fixed size, so the row stands the same way before the count arrives as after. */}
        <span role="status" className="ms-auto h-5 w-40 text-end text-table text-ink-muted">
          {shown && shownRange(page, shown.length)}
        </span>
      </div>
      <Panel skeleton={<TableSkeleton />} what="the audit log" onRetry={reset} label="Audit log">
        <AuditTable search={search} />
      </Panel>
      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onSearch({ ...search, page: page - 1 })}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= pages}
          onClick={() => onSearch({ ...search, page: page + 1 })}
        >
          Next
        </Button>
      </div>
    </>
  )
}
