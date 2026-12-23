import { useSuspenseQuery } from '@tanstack/react-query'
import { Lock } from 'lucide-react'
import type { CaseFile, FieldCheck, SectionName } from '@/contract'
import { isUnclaimed } from '@/domain/compliance/assignment'
import { checkOf, checksRefusal, sectionReview } from '@/domain/compliance/review'
import { meQuery } from '@/web/api/session'
import { Button } from '@/web/components/button'
import { IconTip } from '@/web/components/icon-tip'
import { plural } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { caseQuery, useCheckFields, useClaim } from '../api'
import { CaseHeader } from './case-header'
import { EvidenceSheet } from './evidence-sheet'
import { VerifyOrFlag } from './verify-or-flag'
import { sectionRows, type FieldRow } from './field-rows'
import { clientSection, CLIENT_SECTIONS, type ClientSection, type WorkspaceSection } from './review-sections'

/** How much the section holds, e.g. "7 fields", "1 person" or "4 files" (canvas CmpWorkspace). */
function sectionSize(section: SectionName, file: CaseFile, rows: FieldRow[]) {
  const people = file.application.people.length
  if (section === 'People') return people === 1 ? '1 person' : `${people} people`
  if (section === 'Documents') return plural(rows.length, 'file')

  return plural(rows.length, 'field')
}

type RowProps = {
  section: SectionName
  row: FieldRow
  check: FieldCheck | undefined
  locked: boolean
  onCheck: (check: FieldCheck) => void
}

function Row({ section, row, check, locked, onCheck }: RowProps) {
  const flagged = check?.verdict === 'Flagged'

  return (
    <li className={cn('field-row', flagged && 'field-row-flagged')}>
      <span className="pt-1 text-table text-ink-muted">{row.label}</span>
      <div className="flex min-w-0 flex-col gap-0.5 pt-1">
        <span className={cn('text-table', row.mono && 'font-mono')}>{row.value}</span>
        {row.note && <span className={cn('text-caption text-ink-muted', flagged && 'font-medium')}>{row.note}</span>}
      </div>
      <VerifyOrFlag section={section} row={row} check={check} locked={locked} onCheck={onCheck} />
      {flagged && (
        <div className="field-message">
          <span className="mb-0.5 block text-caption text-ink-muted">Message to the client</span>
          {check.message}
        </div>
      )}
    </li>
  )
}

type SectionFieldsProps = { file: CaseFile; section: ClientSection; locked: boolean }

/** The open section: its fields, each verified or flagged (canvas CmpWorkspace, centre). */
function SectionFields({ file, section: { name: section, label }, locked }: SectionFieldsProps) {
  const checkFields = useCheckFields(file.application.id)
  const rows = sectionRows(file, section)
  const unchecked = rows.filter((row) => !checkOf(file.checks, section, row.field))
  const check = (fieldCheck: FieldCheck) => checkFields.mutate([fieldCheck])
  const verifyAll = () =>
    checkFields.mutate(unchecked.map((row) => ({ section, field: row.field, verdict: 'Verified' })))

  return (
    <>
      {/* As tall as the evidence button, so a section without evidence keeps its title and fields where they were. */}
      <div className="flex min-h-7 items-center gap-2.5">
        <h2 id="section-heading" className="text-section font-semibold">
          {label}
        </h2>
        <span className="text-table text-ink-muted">{sectionSize(section, file, rows)}</span>
        <span className="flex-1" />
        <EvidenceSheet file={file} section={section} />
        <Button variant="tertiary" size="sm" disabled={locked || !unchecked.length} onClick={verifyAll}>
          Verify all unflagged
        </Button>
      </div>
      <ul aria-label="Fields" className="card overflow-hidden">
        {rows.map((row) => (
          <Row
            key={row.field}
            section={section}
            row={row}
            check={checkOf(file.checks, section, row.field)}
            locked={locked}
            onCheck={check}
          />
        ))}
      </ul>
    </>
  )
}

/** How many sections still stand between the case and a decision. */
function decisionHint(file: CaseFile) {
  const left = CLIENT_SECTIONS.filter(
    ({ name }) => sectionReview(file.application, name, file.checks) !== 'Verified',
  ).length
  if (!left) return 'Every section verified.'

  return `Approve needs every section verified: ${plural(left, 'section')} left.`
}

/** The decision bar (canvas `.dbar`): each decision arrives with its slice. */
function DecisionBar({ file }: { file: CaseFile }) {
  const flags = file.checks.filter((check) => check.verdict === 'Flagged').length

  return (
    <div role="region" aria-label="Decision" className="decision-bar">
      <span className="flex-1 text-table text-ink-muted">{decisionHint(file)}</span>
      <IconTip label="Requesting more information arrives in slice 3.6.">
        <Button variant="secondary" disabled focusableWhenDisabled>
          Request more information
          <span className="ms-1 rounded-full bg-neutral-bg px-1.75 text-caption">{flags}</span>
        </Button>
      </IconTip>
      <IconTip label="Rejecting arrives in slice 3.8.">
        <Button variant="secondary" className="text-danger" disabled focusableWhenDisabled>
          Reject…
        </Button>
      </IconTip>
      <IconTip label="Approving arrives in slice 3.8.">
        <Button disabled focusableWhenDisabled>
          Approve
        </Button>
      </IconTip>
    </div>
  )
}

type WorkspacePageProps = { appId: string; section: WorkspaceSection }

/** One case, its sections checked field by field (canvas CmpWorkspace). */
export function WorkspacePage({ appId, section }: WorkspacePageProps) {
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
          <SectionFields file={file} section={clientSection(section)} locked={locked} />
        </section>
      </div>
      {!unclaimed && <DecisionBar file={file} />}
    </div>
  )
}
