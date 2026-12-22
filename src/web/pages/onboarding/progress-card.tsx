import { Check } from 'lucide-react'
import { useId } from 'react'
import { sectionsComplete, sectionsPercent } from '@/domain/applications'
import { APPLICATION_SECTIONS, type Application, type SectionStatus } from '@/contract'
import { SECTIONS } from '@/web/lib/sections'
import { cn } from '@/web/lib/utils'
import { legendOf, type Stage } from './overview-copy'

const RADIUS = 36
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** Each section's bar colour; its label stands out only where work is under way. */
const SEGMENT: Record<SectionStatus, { bar: string; label: string }> = {
  Complete: { bar: 'bg-primary-text', label: 'text-ink-muted' },
  'In progress': { bar: 'bg-info', label: 'text-ink' },
  'Action required': { bar: 'bg-warning', label: 'text-ink' },
  'Not started': { bar: 'bg-neutral-bg', label: 'text-ink-muted' },
}

type ProgressCardProps = {
  application: Application
  /** Draft → Submitted → In review → Approved, with what each one says. */
  stages: Stage[]
  /** The stage the application is at; those before it are done. */
  current: number
}

export function ProgressCard({ application, stages, current }: ProgressCardProps) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className="card grid grid-cols-[96px_minmax(0,1fr)] items-center gap-6 p-4">
      <Ring percent={sectionsPercent(sectionsComplete(application))} />
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-section font-semibold">
            {sectionsComplete(application)} of {APPLICATION_SECTIONS} sections complete
          </h2>
          <span className="text-caption text-ink-muted">{legendOf(application)}</span>
        </div>
        <SectionBar application={application} />
        <Stages stages={stages} current={current} />
      </div>
    </section>
  )
}

function Ring({ percent }: { percent: number }) {
  return (
    <div role="img" aria-label={`${percent}% of sections complete`} className="relative size-24">
      <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
        <circle cx="48" cy="48" r={RADIUS} fill="none" className="stroke-neutral-bg" strokeWidth="8" />
        {percent > 0 && (
          <circle
            cx="48"
            cy="48"
            r={RADIUS}
            fill="none"
            className="stroke-primary-text"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${(percent / 100) * CIRCUMFERENCE} 999`}
            transform="rotate(-90 48 48)"
          />
        )}
      </svg>
      <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-serif text-[22px] leading-7 font-semibold tabular-nums">
        {percent}%
      </span>
    </div>
  )
}

/** One segment per section in its status colour. Hidden from assistive technology: the cards below say the same. */
function SectionBar({ application }: { application: Application }) {
  return (
    <div aria-hidden="true" className="flex gap-1">
      {application.sections.map((section) => (
        <div key={section.name} className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className={cn('block h-1.5 rounded-full', SEGMENT[section.status].bar)} />
          <span className={cn('truncate text-caption', SEGMENT[section.status].label)}>
            {SECTIONS[section.name].short}
          </span>
        </div>
      ))}
    </div>
  )
}

type StageState = 'done' | 'current' | 'later'

/** How each state of stage is drawn (canvas OnbOverview's tracker). */
const STAGE_LOOK: Record<StageState, { dot: string; line: string; label: string }> = {
  done: { dot: 'stage-dot-done', line: 'border-primary-text', label: 'text-ink' },
  current: { dot: 'stage-dot-current', line: 'border-dashed border-primary-text', label: 'font-semibold' },
  later: { dot: 'stage-dot-later', line: 'border-line', label: 'text-ink-muted' },
}

function stateOf(index: number, current: number): StageState {
  if (index < current) return 'done'
  if (index === current) return 'current'

  return 'later'
}

/** The stages in order: done ones ticked, the current one marked as the step it's at. */
function Stages({ stages, current }: { stages: Stage[]; current: number }) {
  return (
    <ol aria-label="Application stages" className="flex gap-2 border-t border-line pt-4">
      {stages.map((stage, i) => {
        const state = stateOf(i, current)
        const look = STAGE_LOOK[state]

        return (
          <li key={stage.label} aria-current={state === 'current' ? 'step' : undefined} className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="mb-1 flex items-center gap-2">
              <span className={cn('stage-dot', look.dot)}>{state === 'done' ? <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} /> : i + 1}</span>
              {i < stages.length - 1 && <span aria-hidden="true" className={cn('h-0 flex-1 border-t-2', look.line)} />}
            </div>
            <span className={cn('text-table', look.label)}>{stage.label}</span>
            <span className="text-caption text-ink-muted">{stage.caption}</span>
          </li>
        )
      })}
    </ol>
  )
}
