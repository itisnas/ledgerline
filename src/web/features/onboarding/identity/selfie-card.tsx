import { Camera } from 'lucide-react'
import { Button } from '@/web/components/button'
import { useBoundField } from '@/web/components/form-context'
import { formatDateTime } from '@/web/lib/format'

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
