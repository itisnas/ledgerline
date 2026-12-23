import { MAX_UPLOAD_BYTES, type UploadedFile } from '@/contract'
import type { FieldProblem } from '../field-problem'

/** Checked by name, as the demo keeps no contents to sniff. */
export const UPLOAD_TYPES = ['.jpg', '.jpeg', '.png', '.pdf']

/** Why a file can't be uploaded, or undefined when it can. */
export function uploadProblem(file: UploadedFile): string | undefined {
  const name = file.name.toLowerCase()
  if (!UPLOAD_TYPES.some((type) => name.endsWith(type))) return 'Upload a JPG, PNG or PDF'

  if (file.size > MAX_UPLOAD_BYTES) return 'Upload a file of 10 MB or less'

  return undefined
}

/** Each file that can't be kept, named by its field, and why. */
export function fileProblems<Field extends string>(
  files: { field: Field; file?: UploadedFile }[],
): FieldProblem<Field>[] {
  return files.flatMap(({ field, file }) => {
    const message = file && uploadProblem(file)

    return message ? [{ field, message }] : []
  })
}
