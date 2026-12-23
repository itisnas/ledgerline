import { z } from 'zod'
import { IsoDateTime, UploadedFile } from './shared.ts'

export const DocumentField = z
  .enum(['incorporation', 'proofOfAddress', 'ownershipChart', 'bankStatement', 'regulatoryLicence'])
  .describe('A row of the Documents checklist. Which rows an application needs depends on its entity type.')
export type DocumentField = z.infer<typeof DocumentField>

export const UploadedDocument = UploadedFile.extend({ uploadedAt: IsoDateTime })
export type UploadedDocument = z.infer<typeof UploadedDocument>

export const DocumentsAnswers = z
  .object({
    incorporation: UploadedDocument.optional().describe('Certificate of incorporation.'),
    proofOfAddress: UploadedDocument.optional().describe('Proof of address, dated in the last 3 months.'),
    ownershipChart: UploadedDocument.optional().describe('Shows everyone who owns 25% or more.'),
    bankStatement: UploadedDocument.optional().describe('Business bank statement, dated in the last 3 months.'),
    regulatoryLicence: UploadedDocument.optional().describe('Fintechs only.'),
  })
  .describe('Section 6: the documents uploaded so far. A removed one is left out.')
export type DocumentsAnswers = z.infer<typeof DocumentsAnswers>
