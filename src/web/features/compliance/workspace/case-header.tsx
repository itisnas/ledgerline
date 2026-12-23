import { Link } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'
import type { CaseFile, Me, ReviewState, Screening } from '@/contract'
import { isUnclaimed } from '@/domain/compliance/assignment'
import { ageTone, timeInQueue } from '@/domain/compliance/queue'
import { sectionReview } from '@/domain/compliance/review'
import { ratingOf } from '@/domain/compliance/risk'
import { isTrueMatch, openHits, screeningSummary } from '@/domain/compliance/screening'
import { Button } from '@/web/components/button'
import { StatusBadge, ToneBadge } from '@/web/components/badges'
import { IconTip } from '@/web/components/icon-tip'
import { formatDateTime, plural } from '@/web/lib/format'
import { RISK_TONE } from '@/web/lib/status'
import { cn } from '@/web/lib/utils'
import { STATUS_LABEL } from '../queue-copy'
import { changesIn } from './field-rows'
import { CLIENT_SECTIONS, COMING_TOOLS, REVIEW_TOOLS, type ToolSection, type WorkspaceSection } from './review-sections'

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
  changed: boolean
  open: boolean
}

function SectionLink({ appId, sectionKey, label, state, changed, open }: SectionLinkProps) {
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
      {changed && (
        <ToneBadge tone="info" className="ms-auto">
          Changed
        </ToneBadge>
      )}
      {/* A changed section's tag takes its words' place, so the row fits; a screen reader still hears them. */}
      <span className={cn('section-state', look.text, changed && 'sr-only')}>{state}</span>
    </Link>
  )
}

/** Screening's tone: plain until it has run, danger while a hit is open or matched, success otherwise. */
function screeningTone(screening: Screening | undefined) {
  if (!screening) return ''
  if (openHits(screening).length || screening.hits.some(isTrueMatch)) return 'text-danger'

  return 'text-success'
}

type ToolState = { state: string; stateClass: string }

const TOOL_STATE: Record<ToolSection, (file: CaseFile) => ToolState> = {
  screening: (file) => ({ state: screeningSummary(file.screening), stateClass: screeningTone(file.screening) }),
  risk: (file) => ({ state: ratingOf(file.risk), stateClass: '' }),
}

type ToolLinkProps = ToolState & {
  appId: string
  sectionKey: ToolSection
  label: string
  icon: LucideIcon
  open: boolean
}

function ToolLink({ appId, sectionKey, label, icon: Icon, state, stateClass, open }: ToolLinkProps) {
  return (
    <Link
      to="/compliance/applications/$appId"
      params={{ appId }}
      search={{ section: sectionKey }}
      aria-current={open ? 'page' : undefined}
      className="review-nav-item"
    >
      <Icon aria-hidden="true" className="size-4" />
      {label}
      <span className={cn('section-state', stateClass)}>{state}</span>
    </Link>
  )
}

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
          changed={changesIn(file, name).length > 0}
          open={key === section}
        />
      ))}
      <span className="review-nav-group">Review</span>
      {REVIEW_TOOLS.map(({ key, label, icon }) => (
        <ToolLink
          key={key}
          appId={file.application.id}
          sectionKey={key}
          label={label}
          icon={icon}
          {...TOOL_STATE[key](file)}
          open={key === section}
        />
      ))}
      {COMING_TOOLS.map(({ label, icon: Icon, slice }) => (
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
    <aside aria-label="Application" className="review-case-column">
      <CaseSummary {...summary} />
      <ReviewNav file={summary.file} section={section} />
    </aside>
  )
}
