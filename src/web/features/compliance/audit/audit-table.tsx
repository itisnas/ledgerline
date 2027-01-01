import { hashKey, useSuspenseQuery } from '@tanstack/react-query'
import { AuditAction, type AuditAsked, type AuditEntry } from '@/contract'
import { AUDIT_ACTION_LABEL } from './audit-action'
import { meQuery } from '@/web/api/session'
import { useAnswered } from '@/web/api/use-answered'
import { ToneBadge } from '@/web/components/badges'
import { DataTable, type DataColumn, type DataTableSort } from '@/web/components/data-table'
import { PanelEmpty } from '@/web/components/panel-empty'
import { PagedTableSkeleton } from '@/web/components/skeletons'
import { formatLogTime } from '@/web/lib/format'
import type { Tone } from '@/web/lib/status'
import { auditQuery } from '../api'
import { ReviewerAvatar } from '../reviewer-avatar'
import { FRAME } from './audit-search'

const ACTION_TONE: Record<AuditAction, Tone> = {
  submitted: 'info',
  claimed: 'neutral',
  assigned: 'neutral',
  field_verified: 'success',
  field_flagged: 'danger',
  hit_resolved: 'success',
  risk_overridden: 'neutral',
  information_requested: 'warning',
  client_resubmitted: 'info',
  approved: 'success',
  rejected: 'danger',
}

/** Without Application, the fixed columns and a 200px detail need this; narrower, the table scrolls sideways. */
const MIN_WIDTH = 688

function columnsFor(you: string): DataColumn<AuditEntry>[] {
  return [
    {
      id: 'when',
      header: 'When',
      width: 140,
      sortable: true,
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
          <span className="truncate">{entry.by.name}</span>
        </span>
      ),
    },
    {
      id: 'action',
      header: 'Action',
      width: 188,
      cell: (entry) => <ToneBadge tone={ACTION_TONE[entry.action]}>{AUDIT_ACTION_LABEL[entry.action]}</ToneBadge>,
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
export function AuditSkeleton({ sort }: { sort?: DataTableSort }) {
  return (
    <PagedTableSkeleton>
      <DataTable
        label="Audit log"
        rows={[]}
        columns={columnsFor('')}
        serverSort={{ sort, onSort: () => {} }}
        minWidth={MIN_WIDTH}
        frame={FRAME}
        loading
      />
    </PagedTableSkeleton>
  )
}

interface AuditTableProps {
  /** The filters, the page and the order. */
  asked: AuditAsked
  sort?: DataTableSort
  onSort: (sort?: DataTableSort) => void
}

/** What the API answers. While it works on a new question the rows are placeholders under the same headings. */
export function AuditTable({ asked, sort, onSort }: AuditTableProps) {
  const { answered, loading } = useAnswered(asked, auditQuery(asked).queryKey)
  const { data } = useSuspenseQuery(auditQuery(answered))
  const { data: me } = useSuspenseQuery(meQuery())

  if (!data.total && !loading) return <PanelEmpty title="No entries match." frame={FRAME} />

  return (
    <DataTable
      label="Audit log"
      rows={data.items}
      columns={columnsFor(me.id)}
      serverSort={{ sort, onSort }}
      minWidth={MIN_WIDTH}
      frame={FRAME}
      loading={loading}
      asked={hashKey([asked])}
    />
  )
}
