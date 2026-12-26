import { useId, useReducer, useRef, type DragEvent } from 'react'
import { flushSync } from 'react-dom'
import type { UploadedDocument } from '@/contract'
import { uploadProblem } from '@/domain/onboarding/uploads'
import { ToneBadge } from '@/web/components/badges'
import { useBoundField } from '@/web/components/form-context'
import { fieldId } from '../sections/field-id'
import {
  ChooseFile,
  RowIcon,
  UploadedFileLine,
  UploadProgress,
  type DocumentCopy,
  type RowIconState,
} from './document-row-parts'
import { noticeAfter, QUIET } from './row-notice'
import { useMockUpload, type Uploading } from './use-mock-upload'

function rowState(uploaded: UploadedDocument | undefined, uploading: Uploading | undefined): RowIconState {
  if (uploading) return 'uploading'

  if (uploaded) return 'uploaded'

  return 'empty'
}

/**
 * One row of the checklist: a drop zone and Upload, then the upload's progress, then the file with Remove.
 * Each change is announced, and keyboard focus moves to the control that replaces the one just used.
 */
export function DocumentRow({ copy }: { copy: DocumentCopy }) {
  const { name, value: uploaded, onChange } = useBoundField<UploadedDocument | undefined>()
  // The id the error summary links to.
  const inputId = fieldId(name)
  const titleId = useId()
  const rowRef = useRef<HTMLLIElement>(null)
  const uploadRef = useRef<HTMLInputElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const removeRef = useRef<HTMLButtonElement>(null)
  const [notice, tell] = useReducer(noticeAfter, QUIET)

  const upload = useMockUpload((file) => {
    const focusWasHere = rowRef.current?.contains(document.activeElement) ?? false
    flushSync(() => onChange({ ...file, uploadedAt: new Date().toISOString() }))
    tell({ type: 'uploaded', name: file.name })

    if (focusWasHere) removeRef.current?.focus()
  })

  /** Starts the upload, unless the file is the wrong type or too big. */
  function choose(chosen: File | undefined) {
    if (!chosen) return

    const file = { name: chosen.name, size: chosen.size }
    const problem = uploadProblem(file)
    if (problem) return tell({ type: 'refused', name: file.name, problem })

    flushSync(() => upload.start(file))
    tell({ type: 'started', name: file.name })
    cancelRef.current?.focus()
  }

  function cancel() {
    flushSync(upload.cancel)
    tell({ type: 'cancelled' })
    uploadRef.current?.focus()
  }

  function remove(file: UploadedDocument) {
    flushSync(() => onChange(undefined))
    tell({ type: 'removed', name: file.name })
    uploadRef.current?.focus()
  }

  /** A file dropped on the row, while it has none and none is on its way. */
  function drop(event: DragEvent) {
    event.preventDefault()

    if (uploaded || upload.uploading) return

    choose(event.dataTransfer.files[0])
  }

  return (
    <li
      ref={rowRef}
      aria-labelledby={titleId}
      aria-busy={upload.uploading ? true : undefined}
      className="document-row"
      onDragOver={(event) => event.preventDefault()}
      onDrop={drop}
    >
      <RowIcon state={rowState(uploaded, upload.uploading)} />
      {upload.uploading && (
        <UploadProgress
          ref={cancelRef}
          titleId={titleId}
          title={copy.title}
          uploading={upload.uploading}
          onCancel={cancel}
        />
      )}
      {!upload.uploading && uploaded && (
        <UploadedFileLine
          ref={removeRef}
          titleId={titleId}
          title={copy.title}
          uploaded={uploaded}
          onRemove={() => remove(uploaded)}
        />
      )}
      {!upload.uploading && !uploaded && (
        <ChooseFile
          ref={uploadRef}
          inputId={inputId}
          titleId={titleId}
          copy={copy}
          refused={notice.refused}
          onChoose={choose}
        />
      )}
      <span role="status" className="sr-only">
        {notice.announcement}
      </span>
    </li>
  )
}

/** A document this entity type doesn't need, e.g. a licence for a company that isn't a fintech. */
export function NotNeededRow({ title, reason }: { title: string; reason: string }) {
  const titleId = useId()

  return (
    <li aria-labelledby={titleId} className="document-row bg-paper">
      <RowIcon state="empty" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span id={titleId} className="text-table font-semibold">
          {title}
        </span>
        <span className="text-caption text-ink-muted">{reason}</span>
      </div>
      <ToneBadge tone="neutral">Not needed</ToneBadge>
    </li>
  )
}
