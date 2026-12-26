import { useEffect, useEffectEvent, useState } from 'react'
import type { UploadedFile } from '@/contract'

/** How long the mock upload takes, in steps, so a presenter can see it and cancel it (canvas OnbS6Docs). */
export const UPLOAD_STEPS = 10

const STEP_MS = 120

export type Uploading = { file: UploadedFile; steps: number }

/** Uploads a file, as far as the demo does: it counts up, then keeps the name and size. Cancel stops it. */
export function useMockUpload(onUploaded: (file: UploadedFile) => void) {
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
