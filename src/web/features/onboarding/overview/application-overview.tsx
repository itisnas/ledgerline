import { Clock, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { sectionsComplete } from '@/domain/onboarding/applications'
import { APPLICATION_SECTIONS, type Application } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { CopyField } from '@/web/components/copy-field'
import { IconTip } from '@/web/components/icon-tip'
import { PageHeader } from '@/web/components/page-header'
import { Panel, PanelEmpty } from '@/web/components/panel'
import { formatDate, formatDateTime, formatDayAndTime, plural } from '@/web/lib/format'
import { required } from '../required'
import { DecisionCard, RequestsCard } from './compliance-notes'
import {
  COMPLETE_ALL_SECTIONS,
  draftNextSteps,
  draftStages,
  rejectedStages,
  REJECTED_NEXT_STEPS,
  resubmitReason,
  reviewDay,
  reviewNextSteps,
  reviewStages,
  sentBackNextSteps,
  sentBackStages,
  submittedStages,
  SUBMITTED_NEXT_STEPS,
  type Stage,
} from '../overview-copy'
import { OverviewAside } from './overview-aside'
import { ProgressCard } from './progress-card'
import { SectionCards } from './section-cards'
import { SubmitApplication } from '../submit-dialog'

/** The reference to copy, the entity type once chosen, and when it was last saved or submitted. */
function HeaderFacts({ application, when }: { application: Application; when: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <CopyField value={application.reference} label="application ID" />
      {application.kind && (
        <>
          <span aria-hidden="true">·</span>
          <span>{application.kind}</span>
        </>
      )}
      <span aria-hidden="true">·</span>
      <span>{when}</span>
    </span>
  )
}

function ExploreBanking() {
  return (
    <IconTip label="The banking preview arrives in slice 4.6.">
      <Button variant="secondary" disabled focusableWhenDisabled>
        <Sparkles aria-hidden="true" className="size-4" />
        Explore what you’ll get
      </Button>
    </IconTip>
  )
}

/**
 * What an overview's status changes: its header's time, its stages, what happens next, and whether there's a banking
 * preview.
 */
type OverviewView = { when: string; stages: Stage[]; nextSteps: string[]; explore: boolean }

type OverviewLayoutProps = {
  application: Application
  view: OverviewView
  /** Under the header: what the status means for the client. */
  banner?: ReactNode
  /** Under the sections, e.g. the Submit row. */
  children?: ReactNode
}

/** The header, progress, sections and end column every overview shares. */
function OverviewLayout({ application, view, banner, children }: OverviewLayoutProps) {
  return (
    <>
      <PageHeader
        title={application.entityName}
        badge={<StatusBadge status={application.status} />}
        subtitle={<HeaderFacts application={application} when={view.when} />}
        actions={view.explore && <ExploreBanking />}
      />
      {banner}
      <div className="overview-grid">
        <div className="flex flex-col gap-4">
          <ProgressCard application={application} stages={view.stages} />
          <SectionCards application={application} />
          {children}
        </div>
        <OverviewAside contact={application.contact} nextSteps={view.nextSteps} />
      </div>
    </>
  )
}

/** Disabled until every section is done, and says why; then it asks before submitting. */
function SubmitRow({ application }: { application: Application }) {
  const allDone = sectionsComplete(application) === APPLICATION_SECTIONS

  return (
    <div className="flex items-center justify-end gap-3">
      <SubmitApplication application={application} reason={allDone ? undefined : COMPLETE_ALL_SECTIONS} />
    </div>
  )
}

type OverviewProps = { application: Application }

function DraftOverview({ application }: OverviewProps) {
  const view: OverviewView = {
    when: `Last saved ${formatDateTime(application.savedAt)}`,
    stages: draftStages(application),
    nextSteps: draftNextSteps(application),
    explore: true,
  }

  return (
    <OverviewLayout application={application} view={view}>
      <SubmitRow application={application} />
    </OverviewLayout>
  )
}

function InfoBanner({ children }: { children: ReactNode }) {
  return (
    <div className="info-banner">
      <Clock aria-hidden="true" className="size-4 shrink-0 text-info" />
      <span>{children}</span>
    </div>
  )
}

/** With compliance, waiting for an analyst (canvas OnbSubmitted). */
function SubmittedOverview({ application }: OverviewProps) {
  const submittedAt = formatDayAndTime(required(application.submittedAt, 'submit date'))
  const view: OverviewView = {
    when: `Submitted ${submittedAt}`,
    stages: submittedStages(application),
    nextSteps: SUBMITTED_NEXT_STEPS,
    explore: true,
  }

  const received = (
    <InfoBanner>
      We’ve received your application. A compliance analyst will pick it up shortly, and we’ll email you when there’s
      news. Submitted {submittedAt}.
    </InfoBanner>
  )

  return <OverviewLayout application={application} view={view} banner={received} />
}

/** A reviewer is checking it (canvas OnbReview). */
function InReviewOverview({ application }: OverviewProps) {
  const submittedOn = formatDate(required(application.submittedAt, 'submit date'))
  const view: OverviewView = {
    when: `Submitted ${submittedOn}`,
    stages: reviewStages(application),
    nextSteps: reviewNextSteps(application),
    explore: true,
  }

  const reviewing = (
    <InfoBanner>
      We’re reviewing your application. We’ll email you when there’s news. Submitted {submittedOn} · in review for{' '}
      {plural(reviewDay(application), 'working day')}.
    </InfoBanner>
  )

  return <OverviewLayout application={application} view={view} banner={reviewing} />
}

/** Compliance sent it back with requests; Resubmit once they're answered (canvas OnbMoreInfo). */
function SentBackOverview({ application }: OverviewProps) {
  const view: OverviewView = {
    when: `Last saved ${formatDateTime(application.savedAt)}`,
    stages: sentBackStages(application),
    nextSteps: sentBackNextSteps(application),
    explore: true,
  }
  return (
    <OverviewLayout application={application} view={view} banner={<RequestsCard application={application} />}>
      <div className="flex items-center justify-end gap-3">
        <SubmitApplication application={application} sending="resubmit" reason={resubmitReason(application)} />
      </div>
    </OverviewLayout>
  )
}

/** Closed: the decision, and nothing left to do (canvas OnbRejected). */
function RejectedOverview({ application }: OverviewProps) {
  const view: OverviewView = {
    when: `Closed ${formatDate(required(application.decidedAt, 'decision date'))}`,
    stages: rejectedStages(application),
    nextSteps: REJECTED_NEXT_STEPS,
    explore: false,
  }

  return <OverviewLayout application={application} view={view} banner={<DecisionCard application={application} />} />
}

/** Every status but Approved, which has its own screen. */
type OverviewStatus = 'Draft' | 'Submitted' | 'In review' | 'More information needed' | 'Rejected'

const OVERVIEW: Record<OverviewStatus, (props: OverviewProps) => ReactNode> = {
  Draft: DraftOverview,
  Submitted: SubmittedOverview,
  'In review': InReviewOverview,
  'More information needed': SentBackOverview,
  Rejected: RejectedOverview,
}

function ApprovedLater({ application }: OverviewProps) {
  return (
    <>
      <PageHeader title={application.entityName} badge={<StatusBadge status={application.status} />} />
      <Panel className="min-h-90" skeleton={null}>
        <PanelEmpty title="Coming soon">The overview for an approved application arrives in slice 3.8.</PanelEmpty>
      </Panel>
    </>
  )
}

/** /onboarding/:appId, for each status. An approved application's screen arrives in slice 3.8. */
export function ApplicationOverview({ application }: { application: Application }) {
  const status = application.status
  if (status === 'Approved') return <ApprovedLater application={application} />

  const Overview = OVERVIEW[status]

  return <Overview application={application} />
}
