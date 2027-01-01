import { z } from 'zod'
import { SubAccountRequest, VirtualIbanRequest } from './accounts.ts'
import { Application, ApplicationStatus, EntityKind } from './applications.ts'
import { Country, Industry, MonthlyVolume, RegisteredCompany } from './onboarding.ts'
import { Person, StaffTitle } from './session.ts'
import { IsoDate, IsoDateTime, PageQuery, pageSchema, SectionName } from './shared.ts'

export const RiskRating = z
  .enum(['low', 'medium', 'high'])
  .describe('The compliance team’s rating. Clients never see it.')
export type RiskRating = z.infer<typeof RiskRating>
export const RISK_RATING = RiskRating.enum

/** An application's status once submitted: the queue never holds a draft. */
export const QueueStatus = ApplicationStatus.exclude(['draft'])
export type QueueStatus = z.infer<typeof QueueStatus>

export const Assignment = z
  .object({ by: Person.describe('The lead who gave it.'), at: IsoDateTime })
  .describe('A lead giving a case to its reviewer.')
export type Assignment = z.infer<typeof Assignment>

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
    reviewer: Person.optional().describe('Absent until someone claims it or is given it.'),
    infoRequestedAt: IsoDateTime.optional(),
    openRequests: z.number().int().describe('Requests waiting on the client.'),
    decidedAt: IsoDateTime.optional(),
    resubmittedAt: IsoDateTime.optional(),
    assignment: Assignment.optional().describe(
      'The last time a lead gave the case to its reviewer; absent if they claimed it.',
    ),
    changedFields: z
      .number()
      .int()
      .describe('Fields the client changed when they last resubmitted; 0 if they haven’t.'),
  })
  .describe('A submitted application as the compliance queue lists it.')
export type QueueItem = z.infer<typeof QueueItem>

export const Reviewer = Person.extend({ title: StaffTitle }).describe(
  'A member of the compliance team, who can be given a case.',
)
export type Reviewer = z.infer<typeof Reviewer>

export const AssignRequest = z.object({ reviewerId: z.string().describe('As `Reviewer.id`.') })
export type AssignRequest = z.infer<typeof AssignRequest>

export const ReviewState = z
  .enum(['not_reviewed', 'verified', 'needs_information'])
  .describe('Where a reviewer is with one of the client’s sections: `verified` once every field is.')
export type ReviewState = z.infer<typeof ReviewState>
export const REVIEW_STATE = ReviewState.enum

/** A reviewer's verdict on one field. */
export const CheckVerdict = z.enum(['verified', 'flagged'])
export type CheckVerdict = z.infer<typeof CheckVerdict>
export const CHECK_VERDICT = CheckVerdict.enum

export const FieldCheck = z
  .object({
    section: SectionName,
    field: z.string().describe('The field’s key within its section, e.g. "registeredAddress".'),
    verdict: CheckVerdict,
    message: z
      .string()
      .trim()
      .min(1, 'Say what the client needs to do.')
      .optional()
      .describe('`flagged` only: what the client is asked, in their words.'),
  })
  .refine((check) => check.verdict === CHECK_VERDICT.verified || check.message, {
    message: 'Say what the client needs to do.',
    path: ['message'],
  })
  .refine((check) => check.verdict === CHECK_VERDICT.flagged || !check.message, {
    message: 'Only a flag carries a message to the client.',
    path: ['message'],
  })
  .describe('A reviewer’s check of one field of the client’s application.')
export type FieldCheck = z.infer<typeof FieldCheck>

export const ChecksRequest = z.object({ checks: z.array(FieldCheck).min(1) })
export type ChecksRequest = z.infer<typeof ChecksRequest>

export const SendInfoRequest = z.object({
  note: z
    .string()
    .trim()
    .describe('A note to the client above the flagged items, shown word for word. Empty for none.'),
})
export type SendInfoRequest = z.infer<typeof SendInfoRequest>

export const ApproveRequest = z.object({
  note: z.string().trim().min(1, 'Write a decision note.').describe('Internal: kept in the audit log.'),
})
export type ApproveRequest = z.infer<typeof ApproveRequest>

export const Approval = ApproveRequest.extend({ by: Person, title: StaffTitle, at: IsoDateTime }).describe(
  'One reviewer’s approval. High risk needs two, from different people, one of them a lead.',
)
export type Approval = z.infer<typeof Approval>

export const RejectionCategory = z.enum(
  ['identity_unverified', 'source_of_funds', 'high_risk_jurisdiction', 'prohibited_business', 'other'],
  { error: 'Choose a reason.' },
)
export type RejectionCategory = z.infer<typeof RejectionCategory>
export const REJECTION_CATEGORY = RejectionCategory.enum

export const RejectRequest = z.object({
  reason: RejectionCategory,
  message: z
    .string()
    .trim()
    .min(1, 'Explain the decision to the client.')
    .describe('Shown on the client’s application, word for word.'),
  note: z.string().trim().min(1, 'Write an internal note.').describe('Internal: the client never sees it.'),
})
export type RejectRequest = z.infer<typeof RejectRequest>

/** What the queue adds to a request: whose it is. */
const Queued = { entityName: z.string().describe('The entity that asked; a sub-account’s parent.') }

export const RequestKind = z.enum(['sub_account', 'virtual_iban'])
export type RequestKind = z.infer<typeof RequestKind>
export const REQUEST_KIND = RequestKind.enum

export const QueuedRequest = z
  .discriminatedUnion('kind', [
    SubAccountRequest.extend({ ...Queued, kind: z.literal(REQUEST_KIND.sub_account) }),
    VirtualIbanRequest.extend({ ...Queued, kind: z.literal(REQUEST_KIND.virtual_iban) }),
  ])
  .describe('A live entity’s request for a sub-account or a virtual IBAN, as compliance’s queue lists it.')
export type QueuedRequest = z.infer<typeof QueuedRequest>

export const RejectQueuedRequest = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Explain the decision to the client.')
    .describe('Shown to the client with the request, word for word.'),
})
export type RejectQueuedRequest = z.infer<typeof RejectQueuedRequest>

export const ScreeningList = z.enum(['sanctions', 'adverse_media', 'pep']).describe('PEP: politically exposed persons.')
export type ScreeningList = z.infer<typeof ScreeningList>
export const SCREENING_LIST = ScreeningList.enum

export const HitVerdict = z.enum(['false_positive', 'true_match'], { error: 'Choose false positive or true match.' })
export type HitVerdict = z.infer<typeof HitVerdict>
export const HIT_VERDICT = HitVerdict.enum

export const ResolveHitRequest = z.object({
  verdict: HitVerdict,
  note: z.string().trim().min(1, 'Say why you resolved it this way.').describe('Internal: the client never sees it.'),
})
export type ResolveHitRequest = z.infer<typeof ResolveHitRequest>

export const HitResolution = ResolveHitRequest.extend({ by: Person, at: IsoDateTime })
export type HitResolution = z.infer<typeof HitResolution>

export const ScreeningHit = z
  .object({
    id: z.string(),
    list: ScreeningList,
    personId: z.string().describe('The person on the application the list entry may be.'),
    similarity: z.number().int().min(0).max(100).describe('How alike the names are, in per cent.'),
    profile: z
      .object({ name: z.string(), born: z.string().describe('A year.'), nationality: z.string(), position: z.string() })
      .describe('The list entry, as the (mock) list gives it.'),
    resolution: HitResolution.optional().describe('Absent while the hit is open.'),
  })
  .describe('A possible match between someone on the application and an entry on a screening list.')
export type ScreeningHit = z.infer<typeof ScreeningHit>

export const Screening = z
  .object({ ranAt: IsoDateTime, hits: z.array(ScreeningHit) })
  .describe(
    'Sanctions, PEP and adverse media checks on the company and its people, run when the case is first claimed or assigned.',
  )
export type Screening = z.infer<typeof Screening>

/** What the risk score counts. */
export const RiskFactorName = z.enum(['country_risk', 'industry', 'expected_volumes', 'entity_type', 'screening'])
export type RiskFactorName = z.infer<typeof RiskFactorName>
export const RISK_FACTOR = RiskFactorName.enum

const FactorPoints = { adds: z.number().int().describe('Points it adds to the score.') }

export const RiskFactor = z
  .discriminatedUnion('name', [
    z.object({
      name: z.literal(RISK_FACTOR.country_risk),
      value: Country.optional().describe('The riskiest country it is from or trades with.'),
      ...FactorPoints,
    }),
    z.object({ name: z.literal(RISK_FACTOR.industry), value: Industry.optional(), ...FactorPoints }),
    z.object({ name: z.literal(RISK_FACTOR.expected_volumes), value: MonthlyVolume.optional(), ...FactorPoints }),
    z.object({ name: z.literal(RISK_FACTOR.entity_type), value: EntityKind.optional(), ...FactorPoints }),
    z.object({
      name: z.literal(RISK_FACTOR.screening),
      ...FactorPoints,
    }),
  ])
  .describe(
    'Something the score counts, and the answer it counted: absent when the client hasn’t given it. What screening found is in `CaseFile.screening`.',
  )
export type RiskFactor = z.infer<typeof RiskFactor>

export const OverrideRiskRequest = z.object({
  rating: RiskRating,
  reason: z.string().trim().min(1, 'Say why you’re changing the rating.'),
})
export type OverrideRiskRequest = z.infer<typeof OverrideRiskRequest>

export const RiskOverride = OverrideRiskRequest.extend({ by: Person, at: IsoDateTime })
export type RiskOverride = z.infer<typeof RiskOverride>

export const RiskAssessment = z
  .object({
    score: z.number().int().min(0).max(100),
    automatic: RiskRating.describe('From the score: `low` 0–34, `medium` 35–64, `high` 65 and over.'),
    factors: z.array(RiskFactor),
    override: RiskOverride.optional().describe('A lead’s rating, which stands in for the automatic one.'),
  })
  .describe('The automatic risk rating and what went into it.')
export type RiskAssessment = z.infer<typeof RiskAssessment>

export const AuditAction = z.enum([
  'submitted',
  'claimed',
  'assigned',
  'field_verified',
  'field_flagged',
  'hit_resolved',
  'risk_overridden',
  'information_requested',
  'client_resubmitted',
  'approved',
  'rejected',
])
export type AuditAction = z.infer<typeof AuditAction>
export const AUDIT_ACTION = AuditAction.enum

export const AuditEntry = z
  .object({
    id: z.string(),
    at: IsoDateTime,
    by: Person.describe('Who did it: a member of the compliance team, or the client.'),
    action: AuditAction,
    applicationId: z.string().optional().describe('Absent for a decision on a live entity’s request.'),
    entityName: z.string().describe('As it was named then.'),
    detail: z.string().describe('What it touched, for the Audit log page, e.g. "Company details · Legal name".'),
    summary: z.string().describe('The same as a sentence, for the case’s own log, e.g. "Verified Legal name".'),
  })
  .describe('One action on a case. The log is append-only: an entry is never changed or removed.')
export type AuditEntry = z.infer<typeof AuditEntry>

export const AuditSort = z.enum(['-at', 'at'])
export type AuditSort = z.infer<typeof AuditSort>

/** Which entries of the log to answer with; whatever is left out keeps every one. */
export const AuditQuery = PageQuery.extend({
  sort: AuditSort.default('-at').describe('A minus sorts from the latest.'),
  q: z.string().optional().describe('Found in the application’s name or the detail.'),
  action: AuditAction.optional(),
  by: z.string().optional().describe('Who did it, as `AuditEntry.by.id`.'),
  from: IsoDate.optional().describe('The first UK day, included.'),
  to: IsoDate.optional().describe('The last UK day, included.'),
})
export type AuditQuery = z.infer<typeof AuditQuery>

/** What a caller asks for; the rest takes its default. */
export type AuditAsked = Partial<AuditQuery>

export const PageOfAudit = pageSchema(AuditEntry)
export type PageOfAudit = z.infer<typeof PageOfAudit>

export const AddNoteRequest = z.object({ text: z.string().trim().min(1, 'Write a note.') })
export type AddNoteRequest = z.infer<typeof AddNoteRequest>

export const Note = AddNoteRequest.extend({ id: z.string(), by: Person, at: IsoDateTime }).describe(
  'An internal note on a case. The client never sees it.',
)
export type Note = z.infer<typeof Note>

export const FieldRef = z
  .object({ section: SectionName, field: z.string().describe('As `FieldCheck.field`.') })
  .describe('One field of the client’s application.')
export type FieldRef = z.infer<typeof FieldRef>

export const CaseFile = z
  .object({
    item: QueueItem,
    application: Application,
    checks: z.array(FieldCheck).describe('Every field the reviewer has verified or flagged so far.'),
    register: RegisteredCompany.optional().describe('The company on the register, for the side-by-side comparison.'),
    screening: Screening.optional().describe('Absent until the case is first claimed or assigned.'),
    risk: RiskAssessment,
    changes: z.array(FieldRef).describe('The fields the client changed when they last resubmitted.'),
    approvals: z.array(Approval).describe('Approvals given so far: one while a `high` risk case waits for its second.'),
    notes: z.array(Note).describe('Oldest first.'),
    audit: z.array(AuditEntry).describe('Everything done on the case, newest first.'),
    previous: Application.optional().describe(
      'The application as the reviewer last saw it, before the client resubmitted: where the old values come from.',
    ),
  })
  .describe('Everything the review workspace shows about one case.')
export type CaseFile = z.infer<typeof CaseFile>
