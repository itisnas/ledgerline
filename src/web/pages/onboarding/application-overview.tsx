import { Clock, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { sectionsComplete } from '@/domain/applications'
import { APPLICATION_SECTIONS, type Application } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { CopyField } from '@/web/components/copy-field'
import { IconTip } from '@/web/components/icon-tip'
import { PageHeader } from '@/web/components/page-header'
import { Panel, PanelEmpty } from '@/web/components/panel'
import { formatDateTime, formatDayAndTime } from '@/web/lib/format'
import { draftNextSteps, draftStages, submittedAtOf, submittedStages, SUBMITTED_NEXT_STEPS, type Stage } from './overview-copy'
import { OverviewAside } from './overview-aside'
import { ProgressCard } from './progress-card'
import { SectionCards } from './section-cards'
import { COMPLETE_ALL_SECTIONS, SubmitApplication } from './submit-dialog'

type LaterStatus = 'In review' | 'More information needed' | 'Approved' | 'Rejected'

/** The overviews still to build, and the slice that builds each one. */
const LATER: Record<LaterStatus, { what: string; slice: string }> = {
  'In review': { what: 'an application in review', slice: '2.9' },
  'More information needed': { what: 'an application that needs more information', slice: '2.9' },
  Rejected: { what: 'a rejected application', slice: '2.9' },
  Approved: { what: 'an approved application', slice: '3.8' },
}

/** /onboarding/:appId. The Draft and Submitted overviews are built; the others name their slice. */
export function ApplicationOverview({ application }: { application: Application }) {
  if (application.status === 'Draft') return <DraftOverview application={application} />
  if (application.status === 'Submitted') return <SubmittedOverview application={application} />

  const { what, slice } = LATER[application.status]

  return (
    <>
      <PageHeader title={application.entityName} badge={<StatusBadge status={application.status} />} />
      <Panel className="min-h-90" skeleton={null}>
        <PanelEmpty title="Coming soon">
          The overview for {what} arrives in slice {slice}.
        </PanelEmpty>
      </Panel>
    </>
  )
}

function DraftOverview({ application }: { application: Application }) {
  const view: OverviewView = {
    when: `Last saved ${formatDateTime(application.savedAt)}`,
    stages: draftStages(application),
    current: 0,
    nextSteps: draftNextSteps(application),
  }

  return (
    <OverviewLayout application={application} view={view}>
      <SubmitRow application={application} />
    </OverviewLayout>
  )
}

/** With compliance, waiting for an analyst (canvas OnbSubmitted). */
function SubmittedOverview({ application }: { application: Application }) {
  const submittedAt = formatDayAndTime(submittedAtOf(application))
  const view: OverviewView = {
    when: `Submitted ${submittedAt}`,
    stages: submittedStages(application),
    current: 1,
    nextSteps: SUBMITTED_NEXT_STEPS,
  }

  const received = (
    <div className="info-banner">
      <Clock aria-hidden="true" className="size-4 shrink-0 text-info" />
      <span>
        We’ve received your application. A compliance analyst will pick it up shortly, and we’ll email you when there’s news. Submitted {submittedAt}.
      </span>
    </div>
  )

  return <OverviewLayout application={application} view={view} banner={received} />
}

/** What an overview's status changes: its header's time, its stages and what happens next. */
type OverviewView = { when: string; stages: Stage[]; current: number; nextSteps: string[] }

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
        actions={<ExploreBanking />}
      />
      {banner}
      <div className="overview-grid">
        <div className="flex flex-col gap-4">
          <ProgressCard application={application} stages={view.stages} current={view.current} />
          <SectionCards application={application} />
          {children}
        </div>
        <OverviewAside contact={application.contact} nextSteps={view.nextSteps} />
      </div>
    </>
  )
}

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

/** Disabled until every section is done, and says why; then it asks before submitting. */
function SubmitRow({ application }: { application: Application }) {
  const allDone = sectionsComplete(application) === APPLICATION_SECTIONS

  return (
    <div className="flex items-center justify-end gap-3">
      <SubmitApplication application={application} reason={allDone ? undefined : COMPLETE_ALL_SECTIONS} />
    </div>
  )
}
