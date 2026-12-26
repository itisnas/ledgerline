import { BookUser, Camera, CheckCircle2, CreditCard, IdCard, Upload, type LucideIcon } from 'lucide-react'
import { useId, useRef, useState, type DragEvent } from 'react'
import { IdentityDocument, type Identity, type UploadedFile } from '@/contract'
import { UPLOAD_TYPES, uploadProblem } from '@/domain/onboarding/uploads'
import { Button } from '@/web/components/button'
import { useBoundField } from '@/web/components/form-context'
import { RadioCard, RadioCards } from '@/web/components/radio-cards'
import { formatDateTime, formatFileSize } from '@/web/lib/format'

/** Each document's card (canvas OnbS5Identity). */
const DOCUMENTS: Record<IdentityDocument, { description: string; icon: LucideIcon }> = {
  Passport: { description: 'Photo page only', icon: BookUser },
  'Driving licence': { description: 'Front and back, UK or EU', icon: CreditCard },
  'National ID card': { description: 'Front and back', icon: IdCard },
}

/** What the summary says was sent for each document. */
const SENT: Record<IdentityDocument, string> = {
  Passport: 'Passport · photo page',
  'Driving licence': 'Driving licence · front and back',
  'National ID card': 'National ID card · front and back',
}

/** "1. Your ID document": which one you'll upload. */
export function DocumentChoice() {
  const { value, onChange } = useBoundField<IdentityDocument | undefined>()
  const headingId = useId()

  return (
    <div className="flex flex-col gap-2.5">
      <h2 id={headingId} className="text-section font-semibold">
        1. Your ID document
      </h2>
      <RadioCards
        aria-labelledby={headingId}
        className="grid-cols-3"
        value={value ?? ''}
        onValueChange={(chosen) => onChange(IdentityDocument.parse(chosen))}
      >
        {IdentityDocument.options.map((document) => (
          <RadioCard key={document} value={document} title={document} {...DOCUMENTS[document]} />
        ))}
      </RadioCards>
    </div>
  )
}

/** Why a file was refused, or the tip for taking the photo until one is in. Always there, so a refusal is announced. */
function UploadHint({ id, refused, uploaded }: { id: string; refused: string | undefined; uploaded: boolean }) {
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

/**
 * The camera's view: the oval to fit your face in, and the placeholder picture once taken. Always in the dark theme's
 * colours, whatever the page's.
 */
function CameraView({ captured }: { captured: boolean }) {
  return (
    <div aria-hidden="true" className="dark relative grid h-60 place-items-center overflow-hidden rounded-xl bg-raised">
      <div className="mb-5 grid h-44 w-35 place-items-end overflow-hidden rounded-[50%] border-[3px] border-primary-text shadow-[0_0_0_999px] shadow-paper/55">
        {captured && (
          <svg viewBox="0 0 140 176" className="size-full">
            <rect width="140" height="176" className="fill-portrait-backdrop" />
            <circle cx="70" cy="70" r="34" className="fill-portrait-face" />
            <path d="M14 176c4-40 28-58 56-58s52 18 56 58z" className="fill-portrait-body" />
          </svg>
        )}
      </div>
      <span className="absolute inset-x-0 bottom-2.5 text-center text-xs text-ink">
        {captured ? 'Picture taken' : 'Fit your face inside the oval'}
      </span>
      <span className="absolute inset-s-3 top-3 flex items-center gap-1.5 text-tag text-ink">
        <span className="size-1.5 rounded-full bg-danger" />
        Camera on
      </span>
    </div>
  )
}

/**
 * "2. A quick selfie": a mock camera with an oval frame. Capture takes a placeholder picture (spec: Verify your
 * identity).
 */
export function SelfieCard() {
  const { value: selfieAt, onChange } = useBoundField<string | undefined>()
  const onCapture = () => onChange(new Date().toISOString())
  const onRetake = () => onChange(undefined)

  return (
    <div className="flex flex-col gap-2.5">
      <h2 className="text-section font-semibold">2. A quick selfie</h2>
      <div className="card grid grid-cols-[320px_1fr] items-center gap-5 p-4 shadow-none">
        <CameraView captured={selfieAt !== undefined} />
        <div className="flex flex-col gap-2.5">
          <ul className="flex list-disc flex-col gap-1.5 ps-4.5 text-table">
            <li>Find good light and face the camera.</li>
            <li>Take off glasses and anything covering your face.</li>
            <li>Keep your face inside the oval and press Capture.</li>
          </ul>
          {selfieAt ? (
            <div className="flex items-center gap-3">
              <span className="text-table">Captured {formatDateTime(selfieAt)}</span>
              <Button variant="secondary" size="sm" onClick={onRetake}>
                Retake
              </Button>
            </div>
          ) : (
            <Button className="self-start" onClick={onCapture}>
              <Camera aria-hidden="true" className="size-4" />
              Capture
            </Button>
          )}
          <span className="text-caption text-ink-muted">We only use your selfie to check it matches your ID.</span>
        </div>
      </div>
    </div>
  )
}

type SubmittedCardProps = { identity: Identity; firstName: string }

/** "Identity submitted" (canvas OnbS5Done), and the same card once the check has passed. */
export function SubmittedCard({ identity, firstName }: SubmittedCardProps) {
  const headingId = useId()
  const { document, selfieAt } = identity
  if (!document || !selfieAt) throw new Error('A submitted identity check has its document and selfie')

  const verified = identity.check === 'Verified'
  const checking = `Thanks, ${firstName}. We’re checking your ${document.toLowerCase()} and selfie. This usually takes a few minutes, and the section shows Complete when it’s done.`
  const passed = `Thanks, ${firstName}. Your ${document.toLowerCase()} and selfie are verified.`

  return (
    <section aria-labelledby={headingId} className="card flex flex-col items-start gap-3.5 p-5 shadow-none">
      <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-success-bg text-success">
        <CheckCircle2 className="size-5" />
      </span>
      <div className="flex flex-col gap-1">
        <h2 id={headingId} className="text-section font-semibold">
          {verified ? 'Identity verified' : 'Identity submitted'}
        </h2>
        <p className="text-table text-ink-muted">{verified ? passed : checking}</p>
      </div>
      <dl className="flex w-full flex-col gap-1.5 border-t border-line pt-3 text-table">
        <div className="flex justify-between">
          <dt className="text-ink-muted">Document</dt>
          <dd>{SENT[document]}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-ink-muted">Selfie</dt>
          <dd>Captured {formatDateTime(selfieAt)}</dd>
        </div>
      </dl>
    </section>
  )
}
