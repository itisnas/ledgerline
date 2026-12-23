import { Link } from '@tanstack/react-router'
import { FileText, Search, Shield, type LucideIcon } from 'lucide-react'
import type { CaseFile, Me, ReviewState } from '@/contract'
import { isUnclaimed } from '@/domain/compliance/assignment'
import { ageTone, timeInQueue } from '@/domain/compliance/queue'
import { sectionReview } from '@/domain/compliance/review'
import { Button } from '@/web/components/button'
import { StatusBadge, ToneBadge } from '@/web/components/badges'
import { IconTip } from '@/web/components/icon-tip'
import { formatDateTime, plural } from '@/web/lib/format'
import { RISK_TONE } from '@/web/lib/status'
import { cn } from '@/web/lib/utils'
import { STATUS_LABEL } from '../queue-copy'
import { CLIENT_SECTIONS, type WorkspaceSection } from './review-sections'

function InQueue({ days }: { days: number }) {
  const over = ageTone(days) === 'danger'

  return (
    <span className={cn(over && 'font-semibold')}>{`${plural(days, 'working day')}${over ? ' · over SLA' : ''}`}</span>
  )
}

function Assignee({ reviewer, me }: { reviewer: string | undefined; me: Me }) {
  if (!reviewer) return 'Unassigned'

  return reviewer === me.name ? `${reviewer} (you)` : reviewer
}

type CaseSummaryProps = { file: CaseFile; me: Me; onClaim: () => void; claiming: boolean }

/** Who, how risky, where it is and who holds it (canvas CmpWorkspace, start column). */
function CaseSummary({ file, me, onClaim, claiming }: CaseSummaryProps) {
  const { item } = file

  return (
    <div className="flex flex-col gap-2 border-b border-line p-4">
      <h1 className="font-serif text-[22px] leading-7 font-semibold">{item.entityName}</h1>
      <span className="text-table text-ink-muted">
        <span className="font-mono">{item.reference}</span>
        {item.kind && ` · ${item.kind}`}
      </span>
      <div className="flex flex-wrap gap-1.5">
        <ToneBadge tone={RISK_TONE[item.risk]}>{`${item.risk} risk`}</ToneBadge>
        <StatusBadge status={STATUS_LABEL[item.status]} />
      </div>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-table">
        <dt className="text-ink-muted">Assignee</dt>
        <dd>
          <Assignee reviewer={item.reviewer} me={me} />
        </dd>
        <dt className="text-ink-muted">In queue</dt>
        <dd>
          <InQueue days={timeInQueue(item)} />
        </dd>
        <dt className="text-ink-muted">Submitted</dt>
        <dd>{formatDateTime(item.submittedAt)}</dd>
      </dl>
      {isUnclaimed(item) && (
        <Button className="mt-1 w-full" disabled={claiming} onClick={onClaim}>
          Claim
        </Button>
      )}
    </div>
  )
}

/** A review state's dot and words (canvas `.sdot` and `.sst`); the words carry it, not the colour. */
const STATE_LOOK: Record<ReviewState, { dot: string; text: string }> = {
  Verified: { dot: 'bg-success', text: 'text-success' },
  'Needs information': { dot: 'bg-danger', text: 'text-danger' },
  'Not reviewed': { dot: 'shadow-[inset_0_0_0_1.5px_var(--color-control)]', text: '' },
}

type SectionLinkProps = {
  appId: string
  sectionKey: WorkspaceSection
  label: string
  state: ReviewState
  open: boolean
}

function SectionLink({ appId, sectionKey, label, state, open }: SectionLinkProps) {
  const look = STATE_LOOK[state]

  return (
    <Link
      to="/compliance/applications/$appId"
      params={{ appId }}
      search={{ section: sectionKey }}
      aria-current={open ? 'page' : undefined}
      className="review-nav-item"
    >
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', look.dot)} />
      {label}
      <span className={cn('ms-auto text-[11.5px] font-medium', look.text)}>{state}</span>
    </Link>
  )
}

/** The reviewer's own tools, each arriving with its slice of the console. */
const TOOLS: { label: string; icon: LucideIcon; slice: string }[] = [
  { label: 'Screening', icon: Search, slice: '3.5' },
  { label: 'Risk assessment', icon: Shield, slice: '3.5' },
  { label: 'Notes and audit', icon: FileText, slice: '3.9' },
]

type ReviewNavProps = { file: CaseFile; section: WorkspaceSection }

function ReviewNav({ file, section }: ReviewNavProps) {
  return (
    <nav aria-label="Review sections" className="flex flex-col p-2">
      <span className="review-nav-group pt-1">Client’s sections</span>
      {CLIENT_SECTIONS.map(({ key, name, label }) => (
        <SectionLink
          key={key}
          appId={file.application.id}
          sectionKey={key}
          label={label}
          state={sectionReview(file.application, name, file.checks)}
          open={key === section}
        />
      ))}
      <span className="review-nav-group">Review</span>
      {TOOLS.map(({ label, icon: Icon, slice }) => (
        <IconTip key={label} label={`${label} arrives in slice ${slice}.`}>
          {/* A link without an address, so it can be reached for its tip but goes nowhere yet. */}
          <a role="link" aria-disabled="true" tabIndex={0} className="review-nav-item">
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </a>
        </IconTip>
      ))}
    </nav>
  )
}

type CaseHeaderProps = CaseSummaryProps & { section: WorkspaceSection }

/** The start column: the case, then its sections. */
export function CaseHeader({ section, ...summary }: CaseHeaderProps) {
  return (
    <aside aria-label="Application" className="flex min-w-0 flex-col border-e border-line bg-surface">
      <CaseSummary {...summary} />
      <ReviewNav file={summary.file} section={section} />
    </aside>
  )
}
