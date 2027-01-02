import { z } from 'zod'
import { Currency } from './onboarding.ts'
import { PayeeSummary } from './payees.ts'
import { PaymentCounts } from './payments.ts'
import { APPLICATION_SECTIONS, IsoDateTime, Role } from './shared.ts'

export const EntityStatus = z.enum([
  'active',
  'inactive',
  'draft',
  'submitted',
  'in_review',
  'more_information_needed',
  'approved',
  'rejected',
])
export type EntityStatus = z.infer<typeof EntityStatus>
export const ENTITY_STATUS = EntityStatus.enum

export const EntityType = z.enum(['company', 'sole_trader', 'sub_account', 'fintech', 'fund', 'llp'])
export type EntityType = z.infer<typeof EntityType>
export const ENTITY_TYPE = EntityType.enum

export const AwaitingApproval = z
  .object({ payments: z.number().int(), batches: z.number().int() })
  .describe(
    'What waits for the signed-in user’s approval, leaving out what they created: none for a role that can’t approve.',
  )
export type AwaitingApproval = z.infer<typeof AwaitingApproval>

export const SubAccountPurpose = z
  .enum(['client_funds', 'subsidiary', 'payroll', 'treasury', 'other'], { error: 'Choose what it’s for' })
  .describe('What a sub-account holds money for (canvas GlobalDash).')
export type SubAccountPurpose = z.infer<typeof SubAccountPurpose>
export const SUB_ACCOUNT_PURPOSE = SubAccountPurpose.enum

export const Entity = z
  .object({
    id: z.string(),
    name: z.string(),
    type: EntityType.optional().describe('Absent until the application’s Entity type section is done.'),
    status: EntityStatus,
    role: Role.describe('The signed-in user’s role in it.'),
    approvalLimit: z
      .number()
      .int()
      .optional()
      .describe('The most the signed-in user may approve in it, in pence; absent when they have no limit.'),
    updatedAt: IsoDateTime,
    parentId: z.string().optional().describe('Sub-accounts only: the parent entity’s id.'),
    purpose: SubAccountPurpose.optional().describe('Sub-accounts only: what it holds money for.'),
    sectionsComplete: z
      .number()
      .int()
      .optional()
      .describe(`Applications in progress only: how many of the ${APPLICATION_SECTIONS} sections are done.`),
    openRequests: z
      .number()
      .int()
      .optional()
      .describe('`more_information_needed` only: how many of compliance’s requests are still open.'),
    awaitingApproval: AwaitingApproval.optional().describe(
      'Live and inactive entities only, so its banner and badges are known with the entity list.',
    ),
  })
  .describe('A business the user banks with, live or still an application.')
export type Entity = z.infer<typeof Entity>

export const ActivityTone = z
  .enum(['danger', 'warning', 'info', 'done', 'neutral'])
  .describe('What kind of news it is.')
export type ActivityTone = z.infer<typeof ActivityTone>

export const ActivityEvent = z
  .object({ id: z.string(), entityName: z.string(), message: z.string(), at: IsoDateTime, tone: ActivityTone })
  .describe('One line of the global dashboard’s Recent activity.')
export type ActivityEvent = z.infer<typeof ActivityEvent>

export const EntitySummary = z
  .object({
    accounts: z.number().int().describe('How many accounts it holds, so its dashboard draws a card for each at once.'),
    ibanRequests: z
      .number()
      .int()
      .describe(
        'How many virtual IBAN requests are in review or rejected, so the Accounts page draws a card for each.',
      ),
    ibanRequestsInReview: z.number().int().describe('How many of those compliance has yet to decide.'),
    subAccountRequests: z
      .number()
      .int()
      .describe(
        'How many sub-account requests are in review or rejected, so its Sub-accounts card draws a row for each.',
      ),
    relatedAccounts: z
      .number()
      .int()
      .describe('How many accounts its parent or sub-accounts hold, so the transfer dialog draws a row for each.'),
    payments: PaymentCounts,
    paymentCurrencies: z.array(Currency).describe('Each currency its payments pay in, once, which it may not hold.'),
    payees: PayeeSummary,
  })
  .describe('Every count that decides one of an entity’s banners, badges or tab labels, fetched before its pages draw.')
export type EntitySummary = z.infer<typeof EntitySummary>
