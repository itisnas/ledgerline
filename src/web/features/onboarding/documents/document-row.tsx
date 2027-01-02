import { useId, type DragEvent } from 'react'
import type { UploadedDocument } from '@/contract'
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
import { useDocumentRow } from './use-document-row'
import type { Uploading } from './use-mock-upload'

function rowState(uploaded: UploadedDocument | undefined, uploading: Uploading | undefined): RowIconState {
  if (uploading) return 'uploading'

  if (uploaded) return 'uploaded'

  return 'empty'
}

/** One row of the checklist: a drop zone and Upload, then the upload's progress, then the file with Remove. */
export function DocumentRow({ copy }: { copy: DocumentCopy }) {
  const { name, value: uploaded, onChange } = useBoundField<UploadedDocument | undefined>()
  // The id the error summary links to.
  const inputId = fieldId(name)
  const titleId = useId()
  const row = useDocumentRow(onChange)
  const { uploading, notice } = row

  /** A file dropped on the row, while it has none and none is on its way. */
  function drop(event: DragEvent) {
    event.preventDefault()

    if (uploaded || uploading) return

    row.choose(event.dataTransfer.files[0])
  }

  return (
    <li
      ref={row.rowRef}
      aria-labelledby={titleId}
      aria-busy={uploading ? true : undefined}
      className="document-row"
      onDragOver={(event) => event.preventDefault()}
      onDrop={drop}
    >
      <RowIcon state={rowState(uploaded, uploading)} />
      {uploading && (
        <UploadProgress
          ref={row.cancelRef}
          titleId={titleId}
          title={copy.title}
          uploading={uploading}
          onCancel={row.cancel}
        />
      )}
      {!uploading && uploaded && (
        <UploadedFileLine
          ref={row.removeRef}
          titleId={titleId}
          title={copy.title}
          uploaded={uploaded}
          onRemove={() => row.remove(uploaded)}
        />
      )}
      {!uploading && !uploaded && (
        <ChooseFile
          ref={row.uploadRef}
          inputId={inputId}
          titleId={titleId}
          copy={copy}
          refused={notice.refused}
          onChoose={row.choose}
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
