import { FileText, Upload, X } from 'lucide-react'
import type { Ref } from 'react'
import type { UploadedDocument } from '@/contract'
import { UPLOAD_TYPES } from '@/domain/onboarding/uploads'
import { ToneBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { buttonVariants } from '@/web/components/button-variants'
import { Progress } from '@/web/components/progress'
import { formatDate, formatFileSize } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { UPLOAD_STEPS, type Uploading } from './use-mock-upload'

export type RowIconState = 'empty' | 'uploading' | 'uploaded'

/** The tile at the start of the row, tinted by where the document is. */
const ICON_TONE: Record<RowIconState, string> = {
  empty: 'bg-neutral-bg text-neutral',
  uploading: 'bg-info-bg text-info',
  uploaded: 'bg-success-bg text-success',
}

export function RowIcon({ state }: { state: RowIconState }) {
  const Icon = state === 'uploading' ? Upload : FileText

  return (
    <span aria-hidden="true" className={cn('icon-tile', ICON_TONE[state])}>
      <Icon className="size-4.5" strokeWidth={1.75} />
    </span>
  )
}

interface UploadProgressProps {
  ref: Ref<HTMLButtonElement>
  titleId: string
  title: string
  uploading: Uploading
  onCancel: () => void
}

/** "64%", the bar, and how much of the file is in. */
export function UploadProgress({ ref, titleId, title, uploading, onCancel }: UploadProgressProps) {
  const percent = Math.round((uploading.steps / UPLOAD_STEPS) * 100)
  const sent = (uploading.file.size * uploading.steps) / UPLOAD_STEPS

  return (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex justify-between">
          <span id={titleId} className="text-table font-semibold">
            {title}
          </span>
          <span className="text-caption tabular-nums">{percent}%</span>
        </div>
        <Progress value={percent} aria-label={`Uploading ${uploading.file.name}`} />
        <span className="text-caption text-ink-muted">
          {uploading.file.name} · {formatFileSize(sent)} of {formatFileSize(uploading.file.size)}
        </span>
      </div>
      <Button ref={ref} variant="ghost" size="sm" aria-label="Cancel upload" onClick={onCancel}>
        Cancel
      </Button>
    </>
  )
}

interface UploadedFileLineProps {
  ref: Ref<HTMLButtonElement>
  titleId: string
  title: string
  uploaded: UploadedDocument
  onRemove: () => void
}

/** The file that's in: its name, size and date, and Remove. */
export function UploadedFileLine({ ref, titleId, title, uploaded, onRemove }: UploadedFileLineProps) {
  return (
    <>
      <div className="flex min-w-0 flex-1 flex-col">
        <span id={titleId} className="text-table font-semibold">
          {title}
        </span>
        <span className="text-caption text-ink-muted">
          {uploaded.name} · {formatFileSize(uploaded.size)} · uploaded {formatDate(uploaded.uploadedAt)}
        </span>
      </div>
      <ToneBadge tone="success">Uploaded</ToneBadge>
      <Button ref={ref} variant="ghost" size="icon-sm" aria-label={`Remove ${uploaded.name}`} onClick={onRemove}>
        <X aria-hidden="true" className="size-4" />
      </Button>
    </>
  )
}

/** What a row says about its document. */
export type DocumentCopy = {
  title: string
  hint: string
  /** Names the file input, e.g. "Upload ownership chart". */
  uploadLabel: string
}

interface ChooseFileProps {
  ref: Ref<HTMLInputElement>
  inputId: string
  titleId: string
  copy: DocumentCopy
  /** Why the last file chosen was refused, if it was. */
  refused: string | undefined
  onChoose: (file: File | undefined) => void
}

/** Nothing in yet: what the document is, and the file input behind Upload. */
export function ChooseFile({ ref, inputId, titleId, copy, refused, onChoose }: ChooseFileProps) {
  return (
    <>
      <div className="flex min-w-0 flex-1 flex-col">
        <span id={titleId} className="text-table font-semibold">
          {copy.title}
        </span>
        <span className="text-caption text-ink-muted">{copy.hint}</span>
        <span className="text-caption text-danger">{refused}</span>
      </div>
      <span className="text-table text-ink-muted">Drag a file here or</span>
      <label
        className={cn(
          buttonVariants({ variant: 'secondary', size: 'sm' }),
          'has-focus-visible:outline-2 has-focus-visible:outline-primary-text',
        )}
      >
        <Upload aria-hidden="true" className="size-3.5" />
        Upload
        <input
          ref={ref}
          id={inputId}
          type="file"
          accept={UPLOAD_TYPES.join(',')}
          className="sr-only"
          aria-label={copy.uploadLabel}
          aria-invalid={refused ? true : undefined}
          onChange={(event) => onChoose(event.target.files?.[0])}
        />
      </label>
    </>
  )
}
