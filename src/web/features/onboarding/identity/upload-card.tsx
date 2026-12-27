import { CheckCircle2, Upload } from 'lucide-react'
import { useId, useRef, useState, type DragEvent } from 'react'
import type { UploadedFile } from '@/contract'
import { UPLOAD_TYPES, uploadProblem } from '@/domain/onboarding/uploads'
import { Button } from '@/web/components/button'
import { useBoundField } from '@/web/components/form-context'
import { formatFileSize } from '@/web/lib/format'

interface UploadHintProps {
  id: string
  refused: string | undefined
  uploaded: boolean
}

/** Why a file was refused, or the tip for taking the photo until one is in. Always there, so a refusal is announced. */
function UploadHint({ id, refused, uploaded }: UploadHintProps) {
  if (refused) {
    return (
      <p id={id} aria-live="polite" className="text-table text-danger">
        {refused}
      </p>
    )
  }

  return (
    <p id={id} aria-live="polite" className="text-table text-ink-muted">
      {uploaded ? '' : 'Make sure all four corners are visible.'}
    </p>
  )
}

/** Where the file goes: a click opens the picker; the card around it takes a drop. */
function DropZone({ inputRef }: { inputRef: React.RefObject<HTMLInputElement | null> }) {
  return (
    <div className="flex h-37.5 flex-col items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-dashed border-control text-center">
      <Upload aria-hidden="true" className="size-5 text-ink-muted" />
      <span className="text-table">
        <button type="button" className="link font-medium" onClick={() => inputRef.current?.click()}>
          Choose a file
        </button>{' '}
        or drag it here
      </span>
      <span className="text-caption text-ink-muted">JPG, PNG or PDF, up to 10 MB</span>
    </div>
  )
}

/** A drawing of an ID card: the demo keeps no file contents to show (canvas OnbS5Identity). */
function Thumbnail() {
  return (
    <div
      aria-hidden="true"
      className="grid h-37.5 place-items-center overflow-hidden rounded-lg border border-line bg-paper"
    >
      <div className="flex h-32.5 w-52.5 gap-2.5 rounded-lg border border-id-card-edge bg-id-card p-3">
        <span className="h-17.5 w-13.5 rounded bg-id-card-photo" />
        <span className="flex flex-1 flex-col gap-1.5">
          <span className="h-2 w-4/5 rounded-bar bg-id-card-name" />
          <span className="h-1.5 w-3/5 rounded-bar bg-id-card-text" />
          <span className="h-1.5 w-[70%] rounded-bar bg-id-card-text" />
          <span className="h-1.5 w-1/2 rounded-bar bg-id-card-text" />
        </span>
      </div>
    </div>
  )
}

/**
 * One side of the document (`label`, e.g. "Back"): a drop zone until a file is chosen, then a thumbnail with its name,
 * size and Replace. A file can be dropped on either.
 */
export function UploadCard({ label }: { label: string }) {
  const { value: file, onChange } = useBoundField<UploadedFile | undefined>()
  const labelId = useId()
  const hintId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [refused, setRefused] = useState<string>()

  /** Keeps the file's name and size, never its contents, unless it is the wrong type or too big. */
  function choose(chosen: File | undefined) {
    if (!chosen) return

    const uploaded = { name: chosen.name, size: chosen.size }
    const problem = uploadProblem(uploaded)
    setRefused(problem)

    if (!problem) onChange(uploaded)
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    choose(event.dataTransfer.files[0])
  }

  return (
    <div
      className="card flex flex-col gap-2.5 p-3 shadow-none"
      onDragOver={(event) => event.preventDefault()}
      onDrop={drop}
    >
      <span id={labelId} className="text-table font-medium">
        {label}
      </span>
      <input
        ref={inputRef}
        type="file"
        accept={UPLOAD_TYPES.join(',')}
        className="sr-only"
        aria-labelledby={labelId}
        aria-describedby={hintId}
        aria-invalid={refused ? true : undefined}
        onChange={(event) => choose(event.target.files?.[0])}
      />
      {file ? <Thumbnail /> : <DropZone inputRef={inputRef} />}
      {file && (
        <div className="flex items-center gap-2 text-table">
          <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-success" />
          <span className="min-w-0 flex-1 truncate">
            <span>{file.name}</span> <span className="text-ink-muted">· {formatFileSize(file.size)}</span>
          </span>
          <Button
            variant="tertiary"
            size="sm"
            onClick={() => inputRef.current?.click()}
            aria-label={`Replace the ${label.toLowerCase()}`}
          >
            Replace
          </Button>
        </div>
      )}
      <UploadHint id={hintId} refused={refused} uploaded={file !== undefined} />
    </div>
  )
}
