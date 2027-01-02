import { useId, useState } from 'react'
import { CHECK_VERDICT, SECTION, type CaseFile, type FieldCheck, type SectionName } from '@/contract'
import { checkOf } from '@/domain/compliance/review'
import { Button } from '@/web/components/button'
import { plural } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { useCheckFields } from '../api'
import { EvidenceSheet } from '../evidence/evidence-sheet'
import { changesIn, previousValue, sectionRows, type FieldRow } from './field-rows'
import type { ClientSection, OpenSheetProps } from '../review-sections'
import { SectionHeading } from '../section-heading'
import { VerifyOrFlag } from './verify-or-flag'

/** How much the section holds, e.g. "7 fields", "1 person" or "4 files" (canvas CmpWorkspace). */
function sectionSize(section: SectionName, file: CaseFile, rows: FieldRow[]) {
  const people = file.application.people.length
  if (section === SECTION.people) return people === 1 ? '1 person' : `${people} people`
  if (section === SECTION.documents) return plural(rows.length, 'file')

  return plural(rows.length, 'field')
}

/** "6 fields · 1 changed" on a resubmission; the size alone otherwise. */
function sectionDetail(section: SectionName, file: CaseFile, rows: FieldRow[]) {
  const size = sectionSize(section, file, rows)
  const changed = changesIn(file, section).length

  return changed ? `${size} · ${changed} changed` : size
}

interface AnswerProps {
  row: FieldRow
  /** Changed when the client resubmitted; `old` is what it held before, if it was there then. */
  changed: boolean
  old: string | undefined
  flagged: boolean
}

/** What the client answered: what it replaces, the answer and its note. */
function Answer({ row, changed, old, flagged }: AnswerProps) {
  return (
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
  )
}

interface RowProps extends Omit<AnswerProps, 'flagged'> {
  section: SectionName
  check: FieldCheck | undefined
  locked: boolean
  onCheck: (check: FieldCheck) => void
  flagging: boolean
  onFlaggingChange: (open: boolean) => void
}

function Row({ section, row, changed, old, check, locked, onCheck, flagging, onFlaggingChange }: RowProps) {
  const flagged = check?.verdict === CHECK_VERDICT.flagged
  const labelId = useId()

  return (
    <li
      aria-labelledby={labelId}
      className={cn('field-row', changed && 'field-row-changed', flagged && 'field-row-flagged')}
    >
      <span id={labelId} className="pt-1 text-table text-ink-muted">
        {row.label}
      </span>
      <Answer row={row} changed={changed} old={old} flagged={flagged} />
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

interface SectionFieldsProps extends OpenSheetProps {
  file: CaseFile
  section: ClientSection
  locked: boolean
}

/** The open section: its fields, each verified or flagged (canvas CmpWorkspace, centre). */
export function SectionFields({ file, section: { name: section, label }, locked, sheet, onSheet }: SectionFieldsProps) {
  const checkFields = useCheckFields(file.application.id)
  // The field whose flag is open, from its row or from the evidence sheet.
  const [flagging, setFlagging] = useState<string>()
  const rows = sectionRows(file, section)
  const changed = changesIn(file, section)
  const unchecked = rows.filter((row) => !checkOf(file.checks, section, row.field))
  const check = (fieldCheck: FieldCheck) => checkFields.mutate([fieldCheck])
  const verifyAll = () =>
    checkFields.mutate(unchecked.map((row) => ({ section, field: row.field, verdict: CHECK_VERDICT.verified })))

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
