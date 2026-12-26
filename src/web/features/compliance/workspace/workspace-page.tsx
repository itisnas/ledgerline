import { useSuspenseQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { Lock, RotateCw } from 'lucide-react'
import type { CaseFile, FieldCheck, Me, SectionName } from '@/contract'
import { isUnclaimed } from '@/domain/compliance/assignment'
import { approvalGaps, secondNeedsALead, type ApprovalGaps } from '@/domain/compliance/approval'
import { checkOf, checksRefusal } from '@/domain/compliance/review'
import { isOpen, isSentBack } from '@/domain/onboarding/applications'
import { clientName } from '@/domain/onboarding/people'
import { meQuery } from '@/web/api/session'
import { Button } from '@/web/components/button'
import { formatDate, formatDateTime, formatList, plural } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { caseQuery, useCheckFields, useClaim } from '../api'
import { fieldsChanged } from '../changes-copy'
import { Approve } from './approve'
import { CaseHeader } from './case-header'
import { EvidenceSheet } from './evidence-sheet'
import { Reject } from './reject'
import { RequestInfo } from './request-info'
import { NotesPanel } from './notes-panel'
import { RiskPanel } from './risk-panel'
import { ScreeningPanel } from './screening-panel'
import { SectionHeading } from './section-heading'
import { VerifyOrFlag } from './verify-or-flag'
import { changesIn, previousValue, sectionRows, type FieldRow } from './field-rows'
import { clientSection, type ClientSection, type OpenSheetProps, type WorkspaceSection } from './review-sections'

/** How much the section holds, e.g. "7 fields", "1 person" or "4 files" (canvas CmpWorkspace). */
function sectionSize(section: SectionName, file: CaseFile, rows: FieldRow[]) {
  const people = file.application.people.length
  if (section === 'People') return people === 1 ? '1 person' : `${people} people`
  if (section === 'Documents') return plural(rows.length, 'file')

  return plural(rows.length, 'field')
}

/** "6 fields · 1 changed" on a resubmission; the size alone otherwise. */
function sectionDetail(section: SectionName, file: CaseFile, rows: FieldRow[]) {
  const size = sectionSize(section, file, rows)
  const changed = changesIn(file, section).length

  return changed ? `${size} · ${changed} changed` : size
}

type RowProps = {
  section: SectionName
  row: FieldRow
  /** Changed when the client resubmitted; `old` is what it held before, if it was there then. */
  changed: boolean
  old: string | undefined
  check: FieldCheck | undefined
  locked: boolean
  onCheck: (check: FieldCheck) => void
  flagging: boolean
  onFlaggingChange: (open: boolean) => void
}

function Row({ section, row, changed, old, check, locked, onCheck, flagging, onFlaggingChange }: RowProps) {
  const flagged = check?.verdict === 'Flagged'
  const labelId = useId()

  return (
    <li
      aria-labelledby={labelId}
      className={cn('field-row', changed && 'field-row-changed', flagged && 'field-row-flagged')}
    >
      <span id={labelId} className="pt-1 text-table text-ink-muted">
        {row.label}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5 pt-1">
        {old && (
          <span className="text-table text-ink-muted line-through">
            <span className="sr-only">Previously: </span>
            {old}
          </span>
        )}
        <span className={cn('text-table', row.mono && 'font-mono', changed && 'font-semibold')}>{row.value}</span>
        {row.note && <span className={cn('text-caption text-ink-muted', flagged && 'font-medium')}>{row.note}</span>}
        {changed && <span className="text-caption text-ink-muted">Changed in the resubmission</span>}
      </div>
      <VerifyOrFlag
        section={section}
        row={row}
        check={check}
        locked={locked}
        onCheck={onCheck}
        flagging={flagging}
        onFlaggingChange={onFlaggingChange}
      />
      {flagged && (
        <div className="field-message">
          <span className="mb-0.5 block text-caption text-neutral">Message to the client</span>
          {check.message}
        </div>
      )}
    </li>
  )
}

type SectionFieldsProps = OpenSheetProps & { file: CaseFile; section: ClientSection; locked: boolean }

/** The open section: its fields, each verified or flagged (canvas CmpWorkspace, centre). */
function SectionFields({ file, section: { name: section, label }, locked, sheet, onSheet }: SectionFieldsProps) {
  const checkFields = useCheckFields(file.application.id)
  // The field whose flag is open, from its row or from the evidence sheet.
  const [flagging, setFlagging] = useState<string>()
  const rows = sectionRows(file, section)
  const changed = changesIn(file, section)
  const unchecked = rows.filter((row) => !checkOf(file.checks, section, row.field))
  const check = (fieldCheck: FieldCheck) => checkFields.mutate([fieldCheck])
  const verifyAll = () =>
    checkFields.mutate(unchecked.map((row) => ({ section, field: row.field, verdict: 'Verified' })))

  return (
    <>
      <SectionHeading title={label} detail={sectionDetail(section, file, rows)}>
        {/* Keyed, so Back to another section takes an open sheet with it, not fading out on that section’s evidence. */}
        <EvidenceSheet
          key={section}
          file={file}
          section={section}
          locked={locked}
          onFlag={setFlagging}
          sheet={sheet}
          onSheet={onSheet}
        />
        <Button variant="tertiary" size="sm" disabled={locked || !unchecked.length} onClick={verifyAll}>
          Verify all unflagged
        </Button>
      </SectionHeading>
      <ul aria-label="Fields" className="card overflow-hidden">
        {rows.map((row) => {
          const isChanged = changed.includes(row.field)

          return (
            <Row
              key={row.field}
              section={section}
              row={row}
              changed={isChanged}
              old={isChanged ? previousValue(file, section, row.field) : undefined}
              check={checkOf(file.checks, section, row.field)}
              locked={locked}
              onCheck={check}
              flagging={flagging === row.field}
              onFlaggingChange={(open) => setFlagging(open ? row.field : undefined)}
            />
          )
        })}
      </ul>
    </>
  )
}

/** "3 sections and 1 hit", "1 hit": what's left, without what isn't. */
function leftToDo({ sections, hits }: ApprovalGaps) {
  const parts = [...(sections ? [plural(sections, 'section')] : []), ...(hits ? [plural(hits, 'hit')] : [])]

  return parts.join(' and ')
}

/** "Verify the changed field in Business profile": the fields the client changed that nobody has checked again. */
function changesToVerify({ changes, checks }: CaseFile) {
  const unchecked = changes.filter((change) => !checkOf(checks, change.section, change.field))
  if (!unchecked.length) return undefined

  const fields = unchecked.length === 1 ? 'the changed field' : `the ${unchecked.length} changed fields`
  const sections = formatList([...new Set(unchecked.map((change) => change.section))])

  return `Verify ${fields} in ${sections}`
}

/** What still stands between the case and approval (canvas CmpWorkspace, the decision bar). */
function decisionHint(file: CaseFile) {
  const { application } = file
  if (isSentBack(application)) {
    if (!application.infoRequestedAt) throw new Error(`${application.id} was sent back without a date`)

    const requests = plural(application.requests.length, 'request')

    return `Waiting on ${clientName(application)}: ${requests} sent ${formatDate(application.infoRequestedAt)}.`
  }

  const [first] = file.approvals
  if (first && secondNeedsALead(file.approvals)) return `${first.by} approved. Waiting for a lead’s second approval.`
  if (first) return `${first.by} approved. Waiting for a second approval.`

  const gaps = approvalGaps(file.application, file.checks, file.screening)
  if (gaps.sanctionsMatch) return 'A true sanctions match blocks approval.'

  const changes = changesToVerify(file)
  if (changes) return `${changes} to decide.`

  const left = leftToDo(gaps)
  if (!left) return 'Every section verified and every hit resolved.'

  return `Approve needs every section verified and every hit resolved: ${left} left.`
}

/** The decision bar (canvas `.dbar`). */
function DecisionBar({ file, me }: { file: CaseFile; me: Me }) {
  return (
    <div role="region" aria-label="Decision" className="decision-bar">
      <span className="flex-1 text-table text-ink-muted">{decisionHint(file)}</span>
      <RequestInfo file={file} me={me} />
      <Reject file={file} me={me} />
      <Approve file={file} me={me} />
    </div>
  )
}

type SectionBodyProps = OpenSheetProps & { file: CaseFile; me: Me; section: WorkspaceSection; locked: boolean }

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

type WorkspacePageProps = OpenSheetProps & { appId: string; section: WorkspaceSection }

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
