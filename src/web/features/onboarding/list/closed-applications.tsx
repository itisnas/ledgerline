import { Link } from '@tanstack/react-router'
import { Building2, ClipboardList } from 'lucide-react'
import { APPLICATION_STATUS, type ApplicationSummary } from '@/contract'
import { buttonVariants } from '@/web/components/button-variants'
import { CountBadge, StatusBadge } from '@/web/components/badges'
import { PanelEmpty } from '@/web/components/panel-empty'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/web/components/table'
import { dateOf } from './application-copy'
import { ENTITY_KIND_LABEL } from '@/web/lib/answer-labels'
import { STATUS_LABEL } from '@/web/lib/status'

const HEADING_ID = 'closed'
const HEADING = 'Closed'
const NARROW_HIDDEN = 'max-[1100px]:hidden'
const ROW_ACTION = buttonVariants({ variant: 'ghost', size: 'sm' })

function ClosedRow({ application }: { application: ApplicationSummary }) {
  const approved = application.status === APPLICATION_STATUS.approved
  const Icon = approved ? Building2 : ClipboardList
  const decided = dateOf(application.decidedAt, 'decision date')

  return (
    <TableRow>
      <TableHead scope="row" className="h-11 text-table font-medium text-ink">
        <span className="flex items-center gap-2.5">
          <Icon aria-hidden="true" className="size-4 text-ink-muted" />
          {application.entityName}
        </span>
      </TableHead>
      <TableCell className={`font-mono text-ink-muted ${NARROW_HIDDEN}`}>{application.reference}</TableCell>
      <TableCell className={`text-ink-muted ${NARROW_HIDDEN}`}>
        {application.kind && ENTITY_KIND_LABEL[application.kind]}
      </TableCell>
      <TableCell>
        <StatusBadge status={STATUS_LABEL[application.status]} />
      </TableCell>
      <TableCell className="text-ink-muted tabular-nums">{decided}</TableCell>
      <TableCell className="whitespace-normal text-ink-muted">
        {approved ? `Live since ${decided}` : application.rejectionReason}
      </TableCell>
      <TableCell className="text-end">
        {approved ? (
          <Link to="/entities/$entityId" params={{ entityId: application.id }} className={ROW_ACTION}>
            Open dashboard
          </Link>
        ) : (
          <Link to="/onboarding/$appId" params={{ appId: application.id }} className={ROW_ACTION}>
            View decision
          </Link>
        )}
      </TableCell>
    </TableRow>
  )
}

/** Decided applications (canvas "Global / Applications"): approved ones are live entities, rejected ones are final. */
export function ClosedApplications({ applications }: { applications: ApplicationSummary[] }) {
  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-section font-semibold">
        <span id={HEADING_ID}>{HEADING}</span>
        <CountBadge count={applications.length} className="bg-neutral-bg text-ink-muted" />
      </h2>
      {applications.length === 0 ? (
        <div className="card flex">
          <PanelEmpty title="No closed applications yet">
            Approved and rejected applications move here once compliance decides.
          </PanelEmpty>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <Table label={HEADING}>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[20%]">Entity</TableHead>
                <TableHead className={`w-[14%] ${NARROW_HIDDEN}`}>Application</TableHead>
                <TableHead className={`w-[14%] ${NARROW_HIDDEN}`}>Type</TableHead>
                <TableHead className="w-[11%]">Decision</TableHead>
                <TableHead className="w-[10%]">Decided</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead className="w-[12%]">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((application) => (
                <ClosedRow key={application.id} application={application} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <p className="text-caption text-ink-muted">
        Sub-account requests aren’t applications. They show on the dashboard as Pending under their parent.
      </p>
    </section>
  )
}
