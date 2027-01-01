import { useQuery, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight, ClipboardList, Eye } from 'lucide-react'
import { entitiesQuery } from '@/web/api/entities'
import { isApplication, isInPreview } from '@/domain/onboarding/applications'
import { APPLICATION_SECTIONS, type Entity } from '@/contract'
import { meQuery } from '@/web/api/session'
import { StatusBadge } from '@/web/components/badges'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { Skeleton } from '@/web/components/skeleton'
import { Progress } from '@/web/components/progress'
import { buttonVariants } from '@/web/components/button-variants'
import { formatDate } from '@/web/lib/format'
import { firstName } from '@/domain/names'
import { cn } from '@/web/lib/utils'
import { STATUS_LABEL } from '@/web/lib/status'

const WELCOME_HEADING_ID = 'welcome'
const STEPS_HEADING_ID = 'how-it-works'
const PREVIEW_HEADING_ID = 'preview-banking'

const STEPS = [
  {
    title: 'Tell us about your business',
    detail: 'Seven short sections: company details, people, identity checks and documents.',
  },
  { title: 'We review it', detail: 'Usually within 2 working days. We’ll tell you if we need anything else.' },
  { title: 'Banking unlocks', detail: 'Accounts, payments, FX and approvals for your business.' },
]

function ApplicationProgress({ application }: { application: Entity }) {
  const done = application.sectionsComplete ?? 0

  return (
    <div className="flex flex-col gap-3.5 p-4">
      <div className="flex items-center gap-3">
        <ClipboardList aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="truncate text-card-title font-semibold">{application.name}</h2>
          <span className="text-caption text-ink-muted">
            Application · Last updated {formatDate(application.updatedAt)}
          </span>
        </div>
        <StatusBadge status={STATUS_LABEL[application.status]} />
      </div>
      <div className="flex items-center gap-3">
        <Progress aria-label="Application progress" value={done} max={APPLICATION_SECTIONS} className="flex-1" />
        <span className="text-caption font-medium text-ink-muted tabular-nums">
          {done} of {APPLICATION_SECTIONS} sections complete
        </span>
      </div>
      <Link
        to="/onboarding/$appId"
        params={{ appId: application.id }}
        className={buttonVariants({ className: 'self-start' })}
      >
        Continue application
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  )
}

function FirstApplication() {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const application = entities.find(isApplication)
  if (!application) return <PanelEmpty className="p-4" title="No application yet" />

  return <ApplicationProgress application={application} />
}

/** Same rows, heights and gaps as ApplicationProgress. */
function ApplicationSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-4" />
        <div className="flex flex-1 flex-col gap-0.5">
          <span className="flex h-5 items-center">
            <Skeleton className="h-3.5 w-36" />
          </span>
          <span className="flex h-4 items-center">
            <Skeleton className="h-3 w-48" />
          </span>
        </div>
        <Skeleton className="h-5.5 w-14 rounded-full" />
      </div>
      <div className="flex h-4 items-center gap-3">
        <Skeleton className="h-1 flex-1" />
        <Skeleton className="h-3 w-36" />
      </div>
      <Skeleton className="h-8 w-44 rounded-lg" />
    </div>
  )
}

function Welcome() {
  const { data: me } = useSuspenseQuery(meQuery())
  const { reset } = useQueryErrorResetBoundary()

  return (
    <section aria-labelledby={WELCOME_HEADING_ID} className="card flex flex-col gap-5 p-6">
      <div className="flex flex-col gap-1">
        <h1 id={WELCOME_HEADING_ID} className="font-serif text-page font-semibold tracking-title">
          Welcome to Ledgerline, {firstName(me.name)}.
        </h1>
        <p className="text-table text-ink-muted">
          Let’s get your business set up. Your application saves as you go, so you can stop and come back any time.
        </p>
      </div>
      <Panel
        label="Your application"
        className="min-h-37 rounded-lg bg-paper shadow-none"
        skeleton={<ApplicationSkeleton />}
        what="your application"
        onRetry={reset}
      >
        <FirstApplication />
      </Panel>
    </section>
  )
}

function HowItWorks() {
  return (
    <section aria-labelledby={STEPS_HEADING_ID} className="card">
      <div className="flex min-h-13 items-center border-b border-line px-4">
        <h2 id={STEPS_HEADING_ID} className="text-section font-semibold">
          How it works
        </h2>
      </div>
      <ol aria-labelledby={STEPS_HEADING_ID} className="grid grid-cols-3 gap-6 px-4 py-5">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex flex-col gap-2">
            {/* Step 1 is filled: it is where a new user is. */}
            <span
              aria-hidden="true"
              className={cn(
                'grid size-7 place-items-center rounded-full text-table font-semibold',
                index === 0 ? 'bg-primary-fill text-on-primary' : 'border border-control',
              )}
            >
              {index + 1}
            </span>
            <h3 className="text-card-title font-semibold">{step.title}</h3>
            <p className="text-table text-ink-muted">{step.detail}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** The way in to the banking preview; none without an application for it to belong to. */
function PreviewLink() {
  const { data: entities } = useQuery(entitiesQuery())
  const application = entities?.find(isInPreview)
  if (!application) return null

  return (
    <Link
      to="/entities/$entityId"
      params={{ entityId: application.id }}
      className={buttonVariants({ variant: 'secondary', className: 'self-start' })}
    >
      Explore a preview of banking
    </Link>
  )
}

function PreviewCard() {
  return (
    <section aria-labelledby={PREVIEW_HEADING_ID} className="card flex flex-col gap-3 p-4">
      <Eye aria-hidden="true" className="size-6 text-primary-text" />
      <h2 id={PREVIEW_HEADING_ID} className="text-section font-semibold">
        See what you’ll get
      </h2>
      <p className="text-table text-ink-muted">
        Look around the real dashboard, accounts and payments, filled with sample data. Nothing can be sent from the
        preview.
      </p>
      <p className="text-table">Banking unlocks when compliance approves your application.</p>
      {/* The button's height, held until the application is known, so nothing moves when it arrives. */}
      <div className="flex min-h-8 flex-col">
        <PreviewLink />
      </div>
    </section>
  )
}

/** `/?view=new-user`, where sign-up lands: what to do first, in place of the stat cards and entities table. */
export function FirstTimeDashboard() {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-start gap-4">
      <div className="flex flex-col gap-4">
        <Welcome />
        <HowItWorks />
      </div>
      <PreviewCard />
    </div>
  )
}
