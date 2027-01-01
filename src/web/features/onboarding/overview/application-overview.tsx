import { Navigate } from '@tanstack/react-router'
import { Clock, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { isDraft, sectionsComplete } from '@/domain/onboarding/applications'
import { APPLICATION_STATUS, APPLICATION_SECTIONS, type Application } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { ButtonLink } from '@/web/components/button-link'
import { CopyField } from '@/web/components/copy-field'
import { PageHeader } from '@/web/components/page-header'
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
import { EntityName } from './entity-name'
import { OverviewAside } from './overview-aside'
import { ProgressCard } from './progress-card'
import { SectionCards } from './section-cards'
import { SubmitApplication } from '../submit-dialog'
import { STATUS_LABEL } from '@/web/lib/status'
import { ENTITY_KIND_LABEL } from '@/web/lib/answer-labels'

/** The reference to copy, the entity type once chosen, and when it was last saved or submitted. */
function HeaderFacts({ application, when }: { application: Application; when: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <CopyField value={application.reference} label="application ID" />
      {application.kind && (
        <>
          <span aria-hidden="true">·</span>
          <span>{ENTITY_KIND_LABEL[application.kind]}</span>
        </>
      )}
      <span aria-hidden="true">·</span>
      <span>{when}</span>
    </span>
  )
}

function ExploreBanking({ entityId }: { entityId: string }) {
  return (
    <ButtonLink to="/entities/$entityId" params={{ entityId }} variant="secondary">
      <Sparkles aria-hidden="true" className="size-4" />
      Explore what you’ll get
    </ButtonLink>
  )
}

/**
 * What an overview's status changes: its header's time, its stages, what happens next, and whether there's a banking
 * preview.
 */
type OverviewView = { when: string; stages: Stage[]; nextSteps: string[]; explore: boolean }

interface OverviewLayoutProps {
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
        title={
          isDraft(application) ? <EntityName key={application.id} application={application} /> : application.entityName
        }
        badge={<StatusBadge status={STATUS_LABEL[application.status]} />}
        subtitle={<HeaderFacts application={application} when={view.when} />}
        actions={view.explore && <ExploreBanking entityId={application.id} />}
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

interface OverviewProps {
  application: Application
}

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
type OverviewStatus = 'draft' | 'submitted' | 'in_review' | 'more_information_needed' | 'rejected'

const OVERVIEW: Record<OverviewStatus, (props: OverviewProps) => ReactNode> = {
  draft: DraftOverview,
  submitted: SubmittedOverview,
  in_review: InReviewOverview,
  more_information_needed: SentBackOverview,
  rejected: RejectedOverview,
}

/** /onboarding/:appId, for each status. An approved application has its own screen (spec: the approved screen). */
export function ApplicationOverview({ application }: { application: Application }) {
  const status = application.status
  if (status === APPLICATION_STATUS.approved)
    return <Navigate to="/onboarding/$appId/live" params={{ appId: application.id }} replace />

  const Overview = OVERVIEW[status]

  return <Overview application={application} />
}
