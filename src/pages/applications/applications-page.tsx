import { useSuspenseQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { applicationsQuery, isOpen } from '@/api/applications'
import type { OpenApplication, OpenStatus } from '@/api/applications'
import { Button } from '@/components/button'
import { CountBadge } from '@/components/badges'
import { PageHeader } from '@/components/page-header'
import { PanelEmpty } from '@/components/panel'
import { cn } from '@/lib/utils'
import { ApplicationCard } from './application-card'
import { ClosedApplications } from './closed-applications'
import { IconTip } from '@/components/icon-tip'

/** Whose move it is, for the summary under the title. */
type Waiting = 'you' | 'drafting' | 'compliance'

const WAITING_ON: Record<OpenStatus, Waiting> = {
  'More information needed': 'you',
  Draft: 'drafting',
  Submitted: 'compliance',
  'In review': 'compliance',
}

/** Cards go in this order: what needs the user first. */
const RANK: Record<Waiting, number> = { you: 0, drafting: 1, compliance: 2 }

const SUMMARY: { waiting: Waiting; label: string; dot: string }[] = [
  { waiting: 'you', label: 'needs you', dot: 'bg-warning' },
  { waiting: 'drafting', label: 'in progress', dot: 'bg-control' },
  { waiting: 'compliance', label: 'with compliance', dot: 'bg-info' },
]

/** The user's applications: open ones as cards, closed ones in a table. */
export function ApplicationsPage() {
  const { data: applications } = useSuspenseQuery(applicationsQuery())
  const open = applications.filter(isOpen).sort((a, b) => RANK[WAITING_ON[a.status]] - RANK[WAITING_ON[b.status]])
  const closed = applications.filter((application) => !isOpen(application))

  return (
    <>
      <PageHeader title="Applications" subtitle={<Summary open={open} closedCount={closed.length} />} actions={<NewEntity />} />
      <section aria-labelledby="in-progress" className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-section font-semibold">
          <span id="in-progress">In progress</span>
          <CountBadge count={open.length} />
        </h2>
        {open.map((application) => (
          <ApplicationCard key={application.id} application={application} />
        ))}
        {open.length === 0 && (
          <div className="card flex">
            <PanelEmpty title="No applications in progress" action={<NewEntity />}>
              Start one to open accounts for another business.
            </PanelEmpty>
          </div>
        )}
      </section>
      <ClosedApplications applications={closed} />
    </>
  )
}

function Summary({ open, closedCount }: { open: OpenApplication[]; closedCount: number }) {
  const countOf = (waiting: Waiting) => open.filter((application) => WAITING_ON[application.status] === waiting).length
  return (
    <ul aria-label="Summary" className="flex items-center gap-3.5 text-ink">
      {SUMMARY.map(({ waiting, label, dot }) => (
        <li key={waiting} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn('size-2 rounded-full', dot)} />
          <b className="font-semibold">{countOf(waiting)}</b> {label}
        </li>
      ))}
      <li className="text-ink-muted">· {closedCount} closed</li>
    </ul>
  )
}

function NewEntity() {
  return (
    <IconTip label="Starting a new entity arrives in slice 2.1.">
      <Button disabled focusableWhenDisabled>
        <Plus aria-hidden="true" className="size-4" />
        New entity
      </Button>
    </IconTip>
  )
}
