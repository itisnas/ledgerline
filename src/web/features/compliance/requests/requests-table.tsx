import { REQUEST_KIND, type QueuedRequest } from '@/contract'
import { inReview } from '@/domain/banking/requests'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { DataTable, type DataColumn } from '@/web/components/data-table'
import { CurrencyFlag } from '@/web/components/money'
import { formatDate } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { ACCOUNT_PURPOSE_LABEL, SUB_ACCOUNT_PURPOSE_LABEL } from '@/web/lib/banking-labels'
import { STATUS_LABEL } from '@/web/lib/status'
import { useApproveRequest, useDeciding } from '../api'

/** Asks for the reason; `opener` is the button to come back to if they cancel. */
export type OnReject = (request: QueuedRequest, opener: HTMLElement) => void

function RequestActions({ request, onReject }: { request: QueuedRequest; onReject: OnReject }) {
  const approve = useApproveRequest(request)
  const deciding = useDeciding(request.id)

  return (
    <span className="flex justify-end gap-1.5">
      <Button
        variant="secondary"
        size="sm"
        className="text-danger"
        aria-label={`Reject… ${request.name}`}
        disabled={deciding}
        onClick={(event) => onReject(request, event.currentTarget)}
      >
        Reject…
      </Button>
      <Button
        size="sm"
        aria-label={`Approve ${request.name}`}
        disabled={deciding}
        // Keeps the keyboard's place, should it fail.
        focusableWhenDisabled
        onClick={() => approve.mutate()}
      >
        Approve
      </Button>
    </span>
  )
}

/*
 * The card's widths at which columns give way, so a seeded purpose stays on one line. Every column needs 1088px; without
 * Requester, 940px. Narrower, Requested goes too and the rest tighten, to fit a 1024px window, whose card is
 * 701px beside a scrollbar.
 * DataTable sets each width inline, so the narrow ones must win.
 */
const REQUESTER_HIDDEN = '@max-[1088px]:hidden'
const REQUESTED_HIDDEN = '@max-[940px]:hidden'

/** Wraps rather than cuts: a reviewer reads the whole of what they decide. */
const WHOLE = 'block wrap-break-word whitespace-normal'
/** The same in a column of fixed width, whose cells have no padding above and below. */
const WHOLE_NAME = cn(WHOLE, 'py-1')

/** Each kind is asked for with purposes of its own. */
const purposeOf = (request: QueuedRequest) =>
  request.kind === REQUEST_KIND.sub_account
    ? SUB_ACCOUNT_PURPOSE_LABEL[request.purpose]
    : ACCOUNT_PURPOSE_LABEL[request.purpose]

const columnsFor = (onReject: OnReject): DataColumn<QueuedRequest>[] => [
  {
    id: 'requestedAt',
    header: 'Requested',
    width: 92,
    className: REQUESTED_HIDDEN,
    cell: (request) => <span className="tabular-nums">{formatDate(request.requestedAt)}</span>,
  },
  {
    id: 'entityName',
    header: 'Parent entity',
    width: 156,
    className: '@max-[940px]:w-28! @max-[940px]:px-2',
    cell: (request) => <span className={WHOLE_NAME}>{request.entityName}</span>,
  },
  {
    id: 'name',
    header: 'Requested name',
    width: 168,
    className: '@max-[940px]:w-28! @max-[940px]:px-2',
    cell: (request) => <span className={cn(WHOLE_NAME, 'font-medium')}>{request.name}</span>,
  },
  {
    id: 'purpose',
    header: 'Purpose',
    className: '@max-[940px]:px-2',
    cell: (request) => <span className={cn(WHOLE, 'text-ink-muted')}>{purposeOf(request)}</span>,
  },
  {
    id: 'currency',
    header: 'Currency',
    width: 88,
    className: '@max-[940px]:w-17! @max-[940px]:px-2',
    cell: (request) => (
      <span className="flex items-center gap-1.5">
        <CurrencyFlag currency={request.currency} />
        {request.currency}
      </span>
    ),
  },
  {
    id: 'requestedBy',
    header: 'Requester',
    width: 148,
    className: REQUESTER_HIDDEN,
    cell: (request) => <span className={WHOLE_NAME}>{request.requestedBy.name}</span>,
  },
  {
    id: 'status',
    header: 'Status',
    width: 112,
    className: '@max-[940px]:w-24! @max-[940px]:px-2',
    cell: (request) => <StatusBadge status={STATUS_LABEL[request.status]} />,
  },
  {
    id: 'actions',
    header: 'Actions',
    headerHidden: true,
    width: 168,
    className: '@max-[940px]:w-40! @max-[940px]:px-2',
    cell: (request) => inReview(request) && <RequestActions request={request} onReject={onReject} />,
  },
]

interface RequestsTableProps {
  requests: QueuedRequest[]
  label: string
  onReject: OnReject
}

/** One kind of request, newest first; the ones in review can be decided from their row (canvas CmpRequests). */
export function RequestsTable({ requests, label, onReject }: RequestsTableProps) {
  // Every column shown in a 1024px window, at its narrowest; a narrower card scrolls sideways.
  return <DataTable label={label} rows={requests} columns={columnsFor(onReject)} minWidth={700} />
}
