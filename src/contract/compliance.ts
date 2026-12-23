import { z } from 'zod'
import { ApplicationStatus, EntityKind } from './applications'
import { Country } from './onboarding'
import { StaffTitle } from './session'
import { IsoDateTime } from './shared'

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
