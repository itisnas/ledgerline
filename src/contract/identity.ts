import { z } from 'zod'
import { IsoDateTime } from './shared'

export const IdentityDocument = z.enum(['Passport', 'Driving licence', 'National ID card'])
export type IdentityDocument = z.infer<typeof IdentityDocument>

/** The largest file an upload accepts (canvas OnbS5Identity). */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

export const UploadedFile = z
  .object({ name: z.string().min(1), size: z.number().int().nonnegative().describe('In bytes.') })
  .describe('A file as the demo keeps it: its name and size, never its contents. JPG, PNG or PDF, up to 10 MB.')
export type UploadedFile = z.infer<typeof UploadedFile>

export const IdentityAnswers = z
  .object({
    document: IdentityDocument.optional(),
    front: UploadedFile.optional().describe('A passport’s photo page, or the front of a licence or ID card.'),
    back: UploadedFile.optional().describe('Licences and ID cards only.'),
    selfieAt: IsoDateTime.optional().describe('When the selfie was captured.'),
  })
  .describe('Section 5: the signed-in user’s own ID document and selfie.')
export type IdentityAnswers = z.infer<typeof IdentityAnswers>

export const IdentityCheck = z.enum(['Not submitted', 'Submitted', 'Verified', 'Failed'])
export type IdentityCheck = z.infer<typeof IdentityCheck>

export const Identity = IdentityAnswers.extend({
  check: IdentityCheck,
  checkChangedAt: IsoDateTime.optional().describe('When the check last moved: started, submitted, or finished.'),
  checkProblem: z.string().optional().describe('Why a Failed check failed, e.g. "Photo didn’t match the ID".'),
})
export type Identity = z.infer<typeof Identity>
