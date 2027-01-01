import { z } from 'zod'
import { DocumentExpiry, IsoDateTime, Liveness, UploadedFile } from './shared.ts'

export const IdentityDocument = z.enum(['passport', 'driving_licence', 'national_id_card'])
export type IdentityDocument = z.infer<typeof IdentityDocument>
export const IDENTITY_DOCUMENT = IdentityDocument.enum

export const IdentityAnswers = z
  .object({
    document: IdentityDocument.optional(),
    front: UploadedFile.optional().describe('A passport’s photo page, or the front of a licence or ID card.'),
    back: UploadedFile.optional().describe('Licences and ID cards only.'),
    selfieAt: IsoDateTime.optional().describe('When the selfie was captured.'),
  })
  .describe('Section 5: the signed-in user’s own ID document and selfie.')
export type IdentityAnswers = z.infer<typeof IdentityAnswers>

export const IdentityCheck = z.enum(['not_submitted', 'submitted', 'verified', 'failed'])
export type IdentityCheck = z.infer<typeof IdentityCheck>
export const IDENTITY_CHECK = IdentityCheck.enum

export const Identity = IdentityAnswers.extend({
  check: IdentityCheck,
  checkChangedAt: IsoDateTime.optional().describe('When the check last moved: started, submitted, or finished.'),
  checkProblem: z.string().optional().describe('Why a failed check failed, e.g. "Photo didn’t match the ID".'),
  liveness: Liveness.optional(),
  documentExpiresOn: DocumentExpiry.optional(),
})
export type Identity = z.infer<typeof Identity>
