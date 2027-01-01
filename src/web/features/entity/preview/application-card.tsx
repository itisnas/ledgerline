import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ENTITY_STATUS, APPLICATION_SECTIONS, type Application, type Entity } from '@/contract'
import {
  isDraft,
  isEditable,
  openRequests,
  sectionsComplete,
  sectionsLeft,
  sectionsPercent,
} from '@/domain/onboarding/applications'
import { SECTION_LABEL } from '@/domain/onboarding/section-names'
import { previewAction } from '@/web/api/entities'
import { buttonVariants } from '@/web/components/button-variants'
import { Panel } from '@/web/components/panel'
import { Progress } from '@/web/components/progress'
import { Skeleton } from '@/web/components/skeleton'
import { applicationQuery } from '@/web/features/onboarding'
import { formatDate, plural } from '@/web/lib/format'
import { STATUS_LABEL } from '@/web/lib/status'

/** Where the application has got to, as its entity says it, so the card's title is right in the first frame. */
function titleOf({ name, status, sectionsComplete: complete }: Entity) {
  if (status === ENTITY_STATUS.draft) {
    if (complete === undefined) throw new Error(`${name} is a draft but has no section count`)

    return `Your application · ${complete} of ${APPLICATION_SECTIONS} sections complete`
  }
  if (status === ENTITY_STATUS.in_review) return 'Your application · in compliance review'

  return `Your application · ${STATUS_LABEL[status].toLowerCase()}`
}

/** What happens next: the client's next step while it's theirs, then compliance's. */
function nextStep(application: Application) {
  if (!isEditable(application)) {
    const submitted = application.submittedAt ? `Submitted ${formatDate(application.submittedAt)}. ` : ''

    return `${submitted}Banking unlocks when compliance approves your application.`
  }

  const requests = openRequests(application).length
  if (requests > 0) return `Resolve ${plural(requests, 'request')} from compliance, then resubmit your application.`

  const section = sectionsLeft(application).at(0)
  if (section) return `Next: ${SECTION_LABEL[section]}. Your progress is saved as you go.`

  return isDraft(application)
    ? 'Every section is done. Submit your application when you’re ready.'
    : 'Every request is answered. Resubmit your application when you’re ready.'
}

function ApplicationProgress({ entity }: { entity: Entity }) {
  const { data: application } = useSuspenseQuery(applicationQuery(entity.id))
  const percent = sectionsPercent(sectionsComplete(application))

  return (
    <div className="flex items-center gap-5 p-4">
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <h2 className="text-card-title font-semibold">{titleOf(entity)}</h2>
          <span className="text-caption font-medium text-ink-muted tabular-nums">{percent}%</span>
        </div>
        <Progress aria-label="Application progress" value={percent} className="*:data-[slot=progress-track]:h-1.5" />
        <p className="text-caption text-ink-muted">{nextStep(application)}</p>
      </div>
      <Link to="/onboarding/$appId" params={{ appId: entity.id }} className={buttonVariants({ variant: 'primary' })}>
        {previewAction(entity)}
      </Link>
    </div>
  )
}

/** The same rows, heights and gaps as ApplicationProgress. */
function ApplicationProgressSkeleton() {
  return (
    <div aria-hidden="true" className="flex items-center gap-5 p-4">
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="flex h-5.5 items-center justify-between">
          <Skeleton className="h-3.5 w-72" />
          <Skeleton className="h-3 w-8" />
        </div>
        <Skeleton className="h-1.5 w-full rounded-full" />
        <span className="flex h-4 items-center">
          <Skeleton className="h-2.5 w-80" />
        </span>
      </div>
      <Skeleton className="h-8 w-42 rounded-lg" />
    </div>
  )
}

/** The application behind a preview, in place of the approvals banner. A panel, so an onboarding outage stays in it. */
export function ApplicationCard({ entity, loading }: { entity: Entity; loading: boolean }) {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <Panel
      label={titleOf(entity)}
      className="min-h-20"
      skeleton={<ApplicationProgressSkeleton />}
      loading={loading}
      what="your application"
      onRetry={reset}
    >
      <ApplicationProgress entity={entity} />
    </Panel>
  )
}
