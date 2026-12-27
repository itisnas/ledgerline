import { useSuspenseQuery } from '@tanstack/react-query'
import { Lock, RotateCw } from 'lucide-react'
import type { CaseFile, Me } from '@/contract'
import { isUnclaimed } from '@/domain/compliance/assignment'
import { checksRefusal } from '@/domain/compliance/review'
import { isOpen } from '@/domain/onboarding/applications'
import { meQuery } from '@/web/api/session'
import { formatDateTime } from '@/web/lib/format'
import { caseQuery, useClaim } from '../api'
import { fieldsChanged } from '../changes-copy'
import { DecisionBar } from '../decision/decision-bar'
import { ScreeningPanel } from '../screening/screening-panel'
import { CaseHeader } from './case-header'
import { NotesPanel } from './notes-panel'
import { clientSection, type OpenSheetProps, type WorkspaceSection } from '../review-sections'
import { RiskPanel } from './risk-panel'
import { SectionFields } from './section-fields'

interface SectionBodyProps extends OpenSheetProps {
  file: CaseFile
  me: Me
  section: WorkspaceSection
  locked: boolean
}

/** The open section: one of the client's, field by field, or one of the reviewer's own. */
function SectionBody({ file, me, section, locked, sheet, onSheet }: SectionBodyProps) {
  if (section === 'screening') return <ScreeningPanel file={file} locked={locked} sheet={sheet} onSheet={onSheet} />
  if (section === 'risk') return <RiskPanel file={file} me={me} />
  if (section === 'notes') return <NotesPanel file={file} you={me.name} />

  const client = clientSection(section)
  if (!client) throw new Error(`${section} is neither a client’s section nor a reviewer’s`)

  return <SectionFields file={file} section={client} locked={locked} sheet={sheet} onSheet={onSheet} />
}

/** Says the client sent the case back changed (canvas CmpWorkspace, Rho). */
function ResubmittedBanner({ file }: { file: CaseFile }) {
  const { resubmittedAt } = file.item
  if (!resubmittedAt) return null

  const when = `Resubmitted ${formatDateTime(resubmittedAt)}.`
  const changed = file.changes.length
  const struck = changed ? '; the old value is struck through' : ''
  const what = `${fieldsChanged(changed)} since your last review${struck}.`

  return (
    <p className="info-banner">
      <RotateCw aria-hidden="true" className="size-4 shrink-0 text-info" />
      {`${when} ${what}`}
    </p>
  )
}

interface WorkspacePageProps extends OpenSheetProps {
  appId: string
  section: WorkspaceSection
}

/** One case, its sections checked field by field (canvas CmpWorkspace). */
export function WorkspacePage({ appId, section, sheet, onSheet }: WorkspacePageProps) {
  const { data: file } = useSuspenseQuery(caseQuery(appId))
  const { data: me } = useSuspenseQuery(meQuery())
  const claim = useClaim(file.item)
  const unclaimed = isUnclaimed(file.item)
  // Reading is open to every reviewer; checking is for the one who holds the case.
  const locked = checksRefusal(file.application, me.name) !== undefined

  return (
    <div className="flex flex-1 flex-col">
      <div className="review-grid">
        <CaseHeader file={file} me={me} section={section} onClaim={() => claim.mutate()} claiming={claim.isPending} />
        <section aria-labelledby="section-heading" className="flex min-w-0 flex-col gap-4 px-8 py-6">
          {unclaimed && (
            <p className="neutral-banner">
              <Lock aria-hidden="true" className="size-4 shrink-0 text-neutral" />
              Unassigned. You can read it now; claim it to verify, flag and decide.
            </p>
          )}
          <ResubmittedBanner file={file} />
          <SectionBody file={file} me={me} section={section} locked={locked} sheet={sheet} onSheet={onSheet} />
        </section>
      </div>
      {!unclaimed && isOpen(file.application) && <DecisionBar file={file} me={me} />}
    </div>
  )
}
