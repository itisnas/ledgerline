import { useReducer, useRef } from 'react'
import { flushSync } from 'react-dom'
import type { UploadedDocument } from '@/contract'
import { uploadProblem } from '@/domain/onboarding/uploads'
import { noticeAfter, QUIET } from './row-notice'
import { useMockUpload } from './use-mock-upload'

/**
 * What a document's row does: choose, cancel and remove its file. Each change is announced, and keyboard focus moves
 * to the control that replaces the one just used, so the page is drawn (`flushSync`) before it moves.
 */
export function useDocumentRow(onChange: (uploaded: UploadedDocument | undefined) => void) {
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

  return { rowRef, uploadRef, cancelRef, removeRef, uploading: upload.uploading, notice, choose, cancel, remove }
}
