import { APPLICATION_STATUS } from '@/contract'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { meQuery } from '@/web/api/session'
import { Avatar } from '@/web/components/avatar'
import { cn } from '@/web/lib/utils'
import type { CardProps } from './card-columns'
import { stagesOf, waitingOnOf, type Stage } from './application-copy'

const DOT: Record<Stage['state'], string> = {
  done: 'grid place-items-center bg-primary-fill text-on-primary',
  current: 'grid place-items-center border-2 border-primary-fill bg-surface',
  next: 'border-[1.5px] border-line bg-surface',
}

/** The line on to the next step: solid behind the current one, dashed ahead of it. */
const LINE: Record<Stage['state'], string> = {
  done: 'border-primary-text',
  current: 'border-dashed border-primary-text',
  next: 'border-line',
}

const LABEL: Record<Stage['state'], string> = {
  done: 'font-medium',
  current: 'font-semibold',
  next: 'font-medium text-ink-muted',
}

interface StageStepProps {
  stage: Stage
  last: boolean
  warning: boolean
}

/** One step: a dot, a line to the next step, the label and its date. The current one can warn. */
function StageStep({ stage, last, warning }: StageStepProps) {
  const current = stage.state === 'current'
  const warned = current && warning

  return (
    <li aria-current={current ? 'step' : undefined} className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div className="flex items-center">
        <span
          aria-hidden="true"
          className={cn('size-5 shrink-0 rounded-full', DOT[stage.state], warned && 'border-warning text-warning')}
        >
          {stage.state === 'done' && <Check className="size-3" strokeWidth={2.5} />}
          {current && <span className={cn('size-2 rounded-full bg-primary-fill', warned && 'bg-warning')} />}
        </span>
        {!last && (
          <span
            aria-hidden="true"
            className={cn('mx-1.5 flex-1 border-t-2', LINE[stage.state], warned && 'border-warning')}
          />
        )}
      </div>
      <span className={cn('text-table', LABEL[stage.state], warned && 'text-warning')}>{stage.label}</span>
      <span className="pe-2 text-caption text-ink-muted">{stage.caption}</span>
    </li>
  )
}

export function Progress({ application }: CardProps) {
  const { data: me } = useSuspenseQuery(meQuery())
  // The board shows one letter for "You", as the top bar's avatar does.
  const waiting = waitingOnOf(application, me.name.charAt(0))
  const warning = application.status === APPLICATION_STATUS.more_information_needed

  return (
    <div className="flex flex-col gap-4 border-e border-line px-4.5 py-4 max-[1359px]:col-span-2 max-[1359px]:border-e-0 max-[1359px]:border-b">
      <ol aria-label="Stages" className="flex items-start">
        {stagesOf(application).map((stage, i, all) => (
          <StageStep key={stage.label} stage={stage} last={i === all.length - 1} warning={warning} />
        ))}
      </ol>
      <div className="mt-auto flex flex-col gap-1.5">
        <span className="text-caption font-medium text-ink-muted">Waiting on</span>
        <div className="flex items-start gap-2.5">
          <Avatar initials={waiting.initials} tone={waiting.tone} className="size-7" />
          <div className="flex flex-col gap-0.5">
            <span className="text-table font-semibold">{waiting.who}</span>
            <span className="text-caption text-ink-muted">{waiting.detail}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
