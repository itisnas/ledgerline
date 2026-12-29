import { useId } from 'react'
import { AddNoteRequest, type AuditEntry, type CaseFile, type Note } from '@/contract'
import { Button } from '@/web/components/button'
import { FieldError } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/web/components/table'
import { Textarea } from '@/web/components/textarea'
import { formatDateTime, formatLogTime } from '@/web/lib/format'
import { useAddNote } from '../api'
import { ReviewerAvatar } from '../reviewer-avatar'
import { SectionHeading } from '../section-heading'

const NOTE_BOX = 'Add an internal note'

function NoteItem({ note, you }: { note: Note; you: string }) {
  return (
    <li className="flex gap-2.5 border-b border-line px-4 py-3">
      <ReviewerAvatar reviewer={note.by} you={you} />
      <div className="flex min-w-0 flex-col gap-0.5 text-table">
        <span>
          <b className="font-semibold">{note.by.name}</b>{' '}
          <span className="text-ink-muted">· {formatDateTime(note.at)}</span>
        </span>
        <span>{note.text}</span>
      </div>
    </li>
  )
}

/** The note being written, bound to its form: named for screen readers, as the canvas draws it without a label. */
function NoteBox() {
  const { value, onChange, error } = useBoundField<string>()
  const id = useId()

  return (
    <div className="flex flex-col gap-1.5">
      <Textarea
        aria-label={NOTE_BOX}
        placeholder={NOTE_BOX}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="min-h-16"
      />
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  )
}

function AddNote({ appId }: { appId: string }) {
  const addNote = useAddNote(appId)
  const form = useAppForm({
    defaultValues: { text: '' },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: AddNoteRequest },
    onSubmit: ({ value, formApi }) => addNote.mutate(AddNoteRequest.parse(value), { onSuccess: () => formApi.reset() }),
  })

  return (
    <form.AppForm>
      <form.Form className="flex flex-col gap-2 px-4 py-3">
        <form.AppField name="text">{() => <NoteBox />}</form.AppField>
        <div className="flex justify-end">
          <Button type="submit" variant="secondary" size="sm" loading={addNote.isPending}>
            Add note
          </Button>
        </div>
      </form.Form>
    </form.AppForm>
  )
}

function NotesCard({ file, you }: { file: CaseFile; you: string }) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="card overflow-hidden">
      <div className="card-header">
        <h3 id={headingId} className="text-card-title font-semibold">
          Internal notes
        </h3>
        <span className="text-caption text-ink-muted">Never shown to the client</span>
      </div>
      {file.notes.length ? (
        <ul aria-labelledby={headingId}>
          {file.notes.map((note) => (
            <NoteItem key={note.id} note={note} you={you} />
          ))}
        </ul>
      ) : (
        <p className="border-b border-line px-4 py-3 text-table text-ink-muted">
          No notes yet. Only the compliance team sees them.
        </p>
      )}
      <AddNote appId={file.application.id} />
    </section>
  )
}

function AuditRow({ entry }: { entry: AuditEntry }) {
  return (
    <TableRow>
      <TableCell className="h-9 px-2.5 py-0 tabular-nums">{formatLogTime(entry.at)}</TableCell>
      <TableCell className="h-9 px-2.5 py-0">{entry.by.name}</TableCell>
      <TableCell className="h-9 px-2.5 py-2 whitespace-normal">{entry.summary}</TableCell>
    </TableRow>
  )
}

const AUDIT = 'Audit'

function AuditCard({ audit }: { audit: AuditEntry[] }) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="card overflow-hidden">
      <div className="card-header">
        <h3 id={headingId} className="text-card-title font-semibold">
          {AUDIT}
        </h3>
        <span className="text-caption text-ink-muted">Append-only · every action, who and when</span>
      </div>
      <Table label={AUDIT} className="table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-[22%] px-2.5">When</TableHead>
            <TableHead className="w-[22%] px-2.5">Who</TableHead>
            <TableHead className="px-2.5">What</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {audit.map((entry) => (
            <AuditRow key={entry.id} entry={entry} />
          ))}
        </TableBody>
      </Table>
    </section>
  )
}

/** The team's internal notes on the case, and everything done to it (canvas CmpWorkspace, Notes and audit). */
export function NotesPanel({ file, you }: { file: CaseFile; you: string }) {
  return (
    <>
      <SectionHeading title="Notes and audit" detail="Internal only" />
      <NotesCard file={file} you={you} />
      <AuditCard audit={file.audit} />
    </>
  )
}
