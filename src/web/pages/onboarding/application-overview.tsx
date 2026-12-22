import { Sparkles } from 'lucide-react'
import { useId } from 'react'
import { sectionsComplete } from '@/domain/applications'
import { APPLICATION_SECTIONS, type Application } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { CopyField } from '@/web/components/copy-field'
import { IconTip } from '@/web/components/icon-tip'
import { PageHeader } from '@/web/components/page-header'
import { Panel, PanelEmpty } from '@/web/components/panel'
import { formatDateTime } from '@/web/lib/format'
import { draftNextSteps } from './overview-copy'
import { OverviewAside } from './overview-aside'
import { ProgressCard } from './progress-card'
import { SectionCards } from './section-cards'

type LaterStatus = 'Submitted' | 'In review' | 'More information needed' | 'Approved' | 'Rejected'

/** The overviews still to build, and the slice that builds each one. */
const LATER: Record<LaterStatus, { what: string; slice: string }> = {
  Submitted: { what: 'a submitted application', slice: '2.8' },
  'In review': { what: 'an application in review', slice: '2.9' },
  'More information needed': { what: 'an application that needs more information', slice: '2.9' },
  Rejected: { what: 'a rejected application', slice: '2.9' },
  Approved: { what: 'an approved application', slice: '3.8' },
}

/** /onboarding/:appId. Only the Draft overview is built so far; the others name their slice. */
export function ApplicationOverview({ application }: { application: Application }) {
  if (application.status === 'Draft') return <DraftOverview application={application} />

  const { what, slice } = LATER[application.status]

  return (
    <>
      <PageHeader title={application.entityName} badge={<StatusBadge status={application.status} />} />
      <Panel className="min-h-[360px]" skeleton={null}>
        <PanelEmpty title="Coming soon">
          The overview for {what} arrives in slice {slice}.
        </PanelEmpty>
      </Panel>
    </>
  )
}

function DraftOverview({ application }: { application: Application }) {
  return (
    <>
      <PageHeader
        title={application.entityName}
        badge={<StatusBadge status="Draft" />}
        subtitle={<HeaderFacts application={application} />}
        actions={<ExploreBanking />}
      />
      <div className="overview-grid">
        <div className="flex flex-col gap-4">
          <ProgressCard application={application} />
          <SectionCards application={application} />
          <SubmitRow allDone={sectionsComplete(application) === APPLICATION_SECTIONS} />
        </div>
        <OverviewAside contact={application.contact} nextSteps={draftNextSteps(application)} />
      </div>
    </>
  )
}

/** The reference to copy, the entity type once chosen, and when it was last saved. */
function HeaderFacts({ application }: { application: Application }) {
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
      <span>Last saved {formatDateTime(application.savedAt)}</span>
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

/** Disabled until every section is done; submitting itself arrives in slice 2.8. */
function SubmitRow({ allDone }: { allDone: boolean }) {
  const reason = allDone ? 'Submitting arrives in slice 2.8.' : 'Complete all sections to submit'
  const reasonId = useId()

  return (
    <div className="flex items-center justify-end gap-3">
      <span id={reasonId} className="text-table text-ink-muted">
        {reason}
      </span>
      <Button disabled focusableWhenDisabled aria-describedby={reasonId}>
        Submit application
      </Button>
    </div>
  )
}
