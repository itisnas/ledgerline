import { FileText, Upload, X } from 'lucide-react'
import { useEffect, useEffectEvent, useId, useRef, useState, type DragEvent, type Ref } from 'react'
import { flushSync } from 'react-dom'
import type { UploadedDocument, UploadedFile } from '@/contract'
import { UPLOAD_TYPES, uploadProblem } from '@/domain/uploads'
import { ToneBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { buttonVariants } from '@/web/components/button-variants'
import { Progress } from '@/web/components/progress'
import { formatDate, formatFileSize } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'

/** How long the mock upload takes, in steps, so a presenter can see it and cancel it (canvas OnbS6Docs). */
const UPLOAD_STEPS = 10
const STEP_MS = 120

/** What a row says about its document. */
export type DocumentCopy = {
  title: string
  hint: string
  /** Names the file input, e.g. "Upload ownership chart". */
  uploadLabel: string
}

type Uploading = { file: UploadedFile; steps: number }

/** Uploads a file, as far as the demo does: it counts up, then keeps the name and size. Cancel stops it. */
function useMockUpload(onUploaded: (file: UploadedFile) => void) {
  const [uploading, setUploading] = useState<Uploading>()

  /** One step on; the last one keeps the file. */
  const step = useEffectEvent((current: Uploading) => {
    const steps = current.steps + 1

    if (steps < UPLOAD_STEPS) {
      setUploading({ ...current, steps })

      return
    }

    setUploading(undefined)
    onUploaded(current.file)
  })

  useEffect(() => {
    if (!uploading) return

    const timer = setTimeout(() => step(uploading), STEP_MS)

    return () => clearTimeout(timer)
  }, [uploading])

  return {
    uploading,
    start: (file: UploadedFile) => setUploading({ file, steps: 0 }),
    cancel: () => setUploading(undefined),
  }
}

type DocumentRowProps = {
  copy: DocumentCopy
  /** The id the error summary links to. */
  inputId: string
  uploaded: UploadedDocument | undefined
  onChange: (uploaded: UploadedDocument | undefined) => void
}

/**
 * One row of the checklist: a drop zone and Upload, then the upload's progress, then the file with Remove.
 * Each change is announced, and keyboard focus moves to the control that replaces the one just used.
 */
export function DocumentRow({ copy, inputId, uploaded, onChange }: DocumentRowProps) {
  const titleId = useId()
  const rowRef = useRef<HTMLLIElement>(null)
  const uploadRef = useRef<HTMLInputElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const removeRef = useRef<HTMLButtonElement>(null)
  const [refused, setRefused] = useState<string>()
  const [announcement, setAnnouncement] = useState('')

  const upload = useMockUpload((file) => {
    const focusWasHere = rowRef.current?.contains(document.activeElement) ?? false
    flushSync(() => onChange({ ...file, uploadedAt: new Date().toISOString() }))
    setAnnouncement(`${file.name} uploaded`)

    if (focusWasHere) removeRef.current?.focus()
  })

  /** Starts the upload, unless the file is the wrong type or too big. */
  function choose(chosen: File | undefined) {
    if (!chosen) return

    const file = { name: chosen.name, size: chosen.size }
    const problem = uploadProblem(file)
    setRefused(problem)

    if (problem) return setAnnouncement(`${file.name} can’t be uploaded. ${problem}.`)

    flushSync(() => upload.start(file))
    setAnnouncement(`Uploading ${file.name}`)
    cancelRef.current?.focus()
  }

  function cancel() {
    flushSync(upload.cancel)
    setAnnouncement('Upload cancelled')
    uploadRef.current?.focus()
  }

  function remove(file: UploadedDocument) {
    flushSync(() => onChange(undefined))
    setAnnouncement(`${file.name} removed`)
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
      {upload.uploading && <UploadProgress ref={cancelRef} titleId={titleId} title={copy.title} uploading={upload.uploading} onCancel={cancel} />}
      {!upload.uploading && uploaded && (
        <UploadedFileLine ref={removeRef} titleId={titleId} title={copy.title} uploaded={uploaded} onRemove={() => remove(uploaded)} />
      )}
      {!upload.uploading && !uploaded && (
        <>
          <div className="flex min-w-0 flex-1 flex-col">
            <span id={titleId} className="text-table font-semibold">
              {copy.title}
            </span>
            <span className="text-caption text-ink-muted">{copy.hint}</span>
            <span className="text-caption text-danger">{refused}</span>
          </div>
          <span className="text-table text-ink-muted">Drag a file here or</span>
          <label className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'has-focus-visible:outline-2 has-focus-visible:outline-primary-text')}>
            <Upload aria-hidden="true" className="size-3.5" />
            Upload
            <input
              ref={uploadRef}
              id={inputId}
              type="file"
              accept={UPLOAD_TYPES.join(',')}
              className="sr-only"
              aria-label={copy.uploadLabel}
              aria-invalid={refused ? true : undefined}
              onChange={(event) => choose(event.target.files?.[0])}
            />
          </label>
        </>
      )}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </li>
  )
}

type RowIconState = 'empty' | 'uploading' | 'uploaded'

function rowState(uploaded: UploadedDocument | undefined, uploading: Uploading | undefined): RowIconState {
  if (uploading) return 'uploading'

  if (uploaded) return 'uploaded'

  return 'empty'
}

/** The tile at the start of the row, tinted by where the document is. */
const ICON_TONE: Record<RowIconState, string> = {
  empty: 'bg-neutral-bg text-neutral',
  uploading: 'bg-info-bg text-info',
  uploaded: 'bg-success-bg text-success',
}

function RowIcon({ state }: { state: RowIconState }) {
  const Icon = state === 'uploading' ? Upload : FileText

  return (
    <span aria-hidden="true" className={cn('grid size-9 shrink-0 place-items-center rounded-[10px]', ICON_TONE[state])}>
      <Icon className="size-[18px]" strokeWidth={1.75} />
    </span>
  )
}

type UploadProgressProps = { ref: Ref<HTMLButtonElement>; titleId: string; title: string; uploading: Uploading; onCancel: () => void }

/** "64%", the bar, and how much of the file is in. */
function UploadProgress({ ref, titleId, title, uploading, onCancel }: UploadProgressProps) {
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

type UploadedFileLineProps = { ref: Ref<HTMLButtonElement>; titleId: string; title: string; uploaded: UploadedDocument; onRemove: () => void }

/** The file that's in: its name, size and date, and Remove. */
function UploadedFileLine({ ref, titleId, title, uploaded, onRemove }: UploadedFileLineProps) {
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
