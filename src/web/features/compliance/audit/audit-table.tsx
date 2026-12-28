import { hashKey, useSuspenseQuery } from '@tanstack/react-query'
import { AuditAction, type AuditEntry } from '@/contract'
import { meQuery } from '@/web/api/session'
import { ToneBadge } from '@/web/components/badges'
import { DataTable, type DataColumn, type DataTableSort } from '@/web/components/data-table'
import { PanelEmpty } from '@/web/components/panel-empty'
import { PagedTableSkeleton } from '@/web/components/skeletons'
import { formatLogTime } from '@/web/lib/format'
import { pageShown } from '@/domain/paging'
import type { Tone } from '@/web/lib/status'
import { auditQuery } from '../api'
import { ReviewerAvatar } from '../reviewer-avatar'
import { FRAME, PAGE_SIZE, shownOf, type AuditSearch } from './audit-search'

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

const NEWEST_FIRST: DataTableSort = { column: 'when', descending: true }

/** Without Application, the fixed columns and a 200px detail need this; narrower, the table scrolls sideways. */
const MIN_WIDTH = 688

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

/** The log while it loads: its own headings over a full page of placeholders. */
export function AuditSkeleton() {
  return (
    <PagedTableSkeleton>
      <DataTable
        label="Audit log"
        rows={[]}
        columns={columnsFor('')}
        initialSort={NEWEST_FIRST}
        minWidth={MIN_WIDTH}
        frame={FRAME}
        loading
      />
    </PagedTableSkeleton>
  )
}

export function AuditTable({ search }: { search: AuditSearch }) {
  const { data: entries } = useSuspenseQuery(auditQuery())
  const { data: me } = useSuspenseQuery(meQuery())
  const shown = shownOf(entries, search)

  if (!shown.length) return <PanelEmpty title="No entries match." frame={FRAME} />

  return (
    <DataTable
      label="Audit log"
      rows={shown}
      columns={columnsFor(me.name)}
      initialSort={NEWEST_FIRST}
      minWidth={MIN_WIDTH}
      frame={FRAME}
      asked={hashKey([search])}
      page={{ index: pageShown(search.page, shown.length, PAGE_SIZE) - 1, size: PAGE_SIZE }}
    />
  )
}
