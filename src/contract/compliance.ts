import { z } from 'zod'
import { Application, ApplicationStatus, EntityKind } from './applications.ts'
import { Country, RegisteredCompany } from './onboarding.ts'
import { StaffTitle } from './session.ts'
import { IsoDateTime, SectionName } from './shared.ts'

export const RiskRating = z
  .enum(['Low', 'Medium', 'High'])
  .describe('The compliance team’s rating. Clients never see it.')
export type RiskRating = z.infer<typeof RiskRating>

/** An application's status once submitted: the queue never holds a draft. */
export const QueueStatus = ApplicationStatus.exclude(['Draft'])
export type QueueStatus = z.infer<typeof QueueStatus>

export const QueueItem = z
  .object({
    id: z.string(),
    reference: z.string().describe('E.g. "APP-2026-0431".'),
    entityName: z.string(),
    kind: EntityKind.optional().describe('Set on every submitted application.'),
    country: Country.optional().describe('Country of incorporation.'),
    risk: RiskRating,
    status: QueueStatus,
    submittedAt: IsoDateTime,
    reviewer: z.string().optional().describe('The reviewer’s name, once someone has claimed it.'),
    infoRequestedAt: IsoDateTime.optional(),
    openRequests: z.number().int().describe('Requests waiting on the client.'),
    decidedAt: IsoDateTime.optional(),
    resubmittedAt: IsoDateTime.optional(),
    changedFields: z
      .number()
      .int()
      .describe('Fields the client changed when they last resubmitted; 0 if they haven’t.'),
  })
  .describe('A submitted application as the compliance queue lists it.')
export type QueueItem = z.infer<typeof QueueItem>

export const Reviewer = z
  .object({ name: z.string(), title: StaffTitle })
  .describe('A member of the compliance team, who can be given a case.')
export type Reviewer = z.infer<typeof Reviewer>

export const AssignRequest = z.object({ reviewer: z.string().describe('The reviewer’s name, as `Reviewer.name`.') })
export type AssignRequest = z.infer<typeof AssignRequest>

export const ReviewState = z
  .enum(['Not reviewed', 'Verified', 'Needs information'])
  .describe('Where a reviewer is with one of the client’s sections: Verified once every field is.')
export type ReviewState = z.infer<typeof ReviewState>

export const FieldCheck = z
  .object({
    section: SectionName,
    field: z.string().describe('The field’s key within its section, e.g. "registeredAddress".'),
    verdict: z.enum(['Verified', 'Flagged']),
    message: z
      .string()
      .trim()
      .min(1, 'Say what the client needs to do.')
      .optional()
      .describe('Flagged only: what the client is asked, in their words.'),
  })
  .refine((check) => check.verdict === 'Verified' || check.message, {
    message: 'Say what the client needs to do.',
    path: ['message'],
  })
  .refine((check) => check.verdict === 'Flagged' || !check.message, {
    message: 'Only a flag carries a message to the client.',
    path: ['message'],
  })
  .describe('A reviewer’s check of one field of the client’s application.')
export type FieldCheck = z.infer<typeof FieldCheck>

export const ChecksRequest = z.object({ checks: z.array(FieldCheck).min(1) })
export type ChecksRequest = z.infer<typeof ChecksRequest>

export const CaseFile = z
  .object({
    item: QueueItem,
    application: Application,
    checks: z.array(FieldCheck).describe('Every field the reviewer has verified or flagged so far.'),
    register: RegisteredCompany.optional().describe('The company on the register, for the side-by-side comparison.'),
  })
  .describe('Everything the review workspace shows about one case.')
export type CaseFile = z.infer<typeof CaseFile>
