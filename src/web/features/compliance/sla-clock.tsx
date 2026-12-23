import { Hourglass } from 'lucide-react'
import { ageTone, SLA_DAYS, type AgeTone } from '@/domain/compliance/queue'
import { daysBetween } from '@/domain/compliance/working-days'
import { FOCUS_RING } from '@/web/components/focus-ring'
import { IconTip } from '@/web/components/icon-tip'
import { formatDate, plural } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { ageText } from './queue-copy'

const STROKE: Record<AgeTone, string> = {
  quiet: 'stroke-ink-muted',
  warning: 'stroke-warning',
  danger: 'stroke-danger',
}

const RADIUS = 6
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const ARC = CIRCUMFERENCE / SLA_DAYS
const GAP = 2

/** An arc per SLA day, filled clockwise for each working day waited, and all of it in danger once over. */
function Clock({ days }: { days: number }) {
  const tone = ageTone(days)

  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 -rotate-90">
      {Array.from({ length: SLA_DAYS }, (_, index) => (
        <circle
          key={index}
          cx="8"
          cy="8"
          r={RADIUS}
          fill="none"
          strokeWidth="2.5"
          strokeDasharray={`${ARC - GAP} ${CIRCUMFERENCE - ARC + GAP}`}
          strokeDashoffset={-index * ARC}
          className={index < days ? STROKE[tone] : 'stroke-line'}
        />
      ))}
    </svg>
  )
}

const TEXT: Record<AgeTone, string> = {
  quiet: 'text-ink-muted',
  warning: 'font-semibold text-warning',
  danger: 'font-semibold text-danger',
}

/** The tooltip's sentence, e.g. "5 working days in queue, over the 3-day SLA". */
function slaSentence(days: number) {
  const over = ageTone(days) === 'danger' ? 'over' : 'within'

  return `${plural(days, 'working day')} in queue, ${over} the ${SLA_DAYS}-day SLA`
}

/**
 * Time in queue against the SLA: the clock and the days, the whole sentence in a tooltip, which focus opens too.
 * Over the SLA is said in words for screen readers, not by the red alone.
 */
export function SlaClock({ days }: { days: number }) {
  const tone = ageTone(days)

  return (
    <IconTip label={slaSentence(days)}>
      <span tabIndex={0} className={cn('inline-flex w-fit items-center gap-2 rounded-sm', FOCUS_RING)}>
        <Clock days={days} />
        <span className={cn('text-table', TEXT[tone])}>
          {ageText(days)}
          {tone === 'danger' && <span className="sr-only"> · over SLA</span>}
        </span>
      </span>
    </IconTip>
  )
}

/**
 * A case waiting on its client: an hourglass and how long it has waited since the requests went out, the requests in
 * a tooltip. Quiet, as the wait is the client's.
 */
export function ClientWait({ requests, since }: { requests: number; since: string }) {
  const days = daysBetween(since)

  return (
    <IconTip
      label={`${plural(requests, 'request')} sent ${formatDate(since)}, with the client for ${plural(days, 'day')}`}
    >
      <span
        tabIndex={0}
        className={cn('inline-flex w-fit items-center gap-2 rounded-sm text-table text-ink-muted', FOCUS_RING)}
      >
        <Hourglass aria-hidden="true" className="size-4 shrink-0" />
        {ageText(days)}
        <span className="sr-only"> with the client</span>
      </span>
    </IconTip>
  )
}
