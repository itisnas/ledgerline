import { z } from 'zod'
import { BusinessProfileAnswers, CompanyDetailsAnswers, EntityTypeAnswers } from './onboarding.ts'
import { DeclarationsAnswers } from './declarations.ts'
import { DocumentsAnswers } from './documents.ts'
import { Identity, IdentityCheck } from './identity.ts'
import { ApplicationPerson } from './people.ts'
import { APPLICATION_SECTIONS, IsoDateTime, SectionName, Version } from './shared.ts'

export const SectionStatus = z.enum(['not_started', 'in_progress', 'complete', 'action_required'])
export type SectionStatus = z.infer<typeof SectionStatus>
export const SECTION_STATUS = SectionStatus.enum

export const ApplicationStatus = z.enum([
  'draft',
  'submitted',
  'in_review',
  'more_information_needed',
  'approved',
  'rejected',
])
export type ApplicationStatus = z.infer<typeof ApplicationStatus>
export const APPLICATION_STATUS = ApplicationStatus.enum

export const EntityKind = z
  .enum([
    'private_limited_company',
    'public_limited_company',
    'llp_or_partnership',
    'sole_trader',
    'fintech_payment_institution',
    'fintech_e_money_institution',
    'fintech_money_service_business',
    'fund_or_holding_company',
  ])
  .describe('The entity type chosen in the application’s first section.')
export type EntityKind = z.infer<typeof EntityKind>
export const ENTITY_KIND = EntityKind.enum

const ApplicationSection = z.object({ name: SectionName, status: SectionStatus, version: Version })
export type ApplicationSection = z.infer<typeof ApplicationSection>

export const InfoRequest = z
  .object({
    section: SectionName,
    message: z.string().describe('In the compliance team’s words, shown to the client.'),
  })
  .describe('Something compliance sent back. Open until the client resubmits.')
export type InfoRequest = z.infer<typeof InfoRequest>

const Contact = z.object({ name: z.string(), email: z.email(), phone: z.string() })
export type Contact = z.infer<typeof Contact>

export const Application = z
  .object({
    id: z.string().describe('The entity’s id: an application and its entity share one.'),
    reference: z.string().describe('E.g. "APP-2026-0422".'),
    entityName: z.string(),
    kind: EntityKind.optional().describe('Absent until the Entity type section is done.'),
    entityType: EntityTypeAnswers,
    companyDetails: CompanyDetailsAnswers,
    businessProfile: BusinessProfileAnswers,
    status: ApplicationStatus,
    startedAt: IsoDateTime,
    savedAt: IsoDateTime.describe(
      'When the client last saved any section or the name; when it was started, until then.',
    ),
    sectionsFinishedAt: IsoDateTime.optional(),
    submittedAt: IsoDateTime.optional(),
    reviewStartedAt: IsoDateTime.optional(),
    infoRequestedAt: IsoDateTime.optional(),
    decidedAt: IsoDateTime.optional(),
    liveAt: IsoDateTime.optional().describe('`approved` only: when its accounts open, 5 seconds after the approval.'),
    reviewer: z.string().optional().describe('The compliance reviewer, once one has claimed it.'),
    rejectionReason: z.string().optional(),
    sections: z.array(ApplicationSection).length(APPLICATION_SECTIONS),
    requests: z.array(InfoRequest),
    infoNote: z.string().optional().describe('The reviewer’s own words above the requests, if they added any.'),
    people: z.array(ApplicationPerson),
    identity: Identity.describe('Section 5. The signed-in user’s card in People shows this check.'),
    documents: DocumentsAnswers,
    declarations: DeclarationsAnswers,
    contact: Contact.describe('The client’s onboarding contact at Ledgerline.'),
  })
  .describe('An onboarding application: what the client has filled in, and where compliance is with it.')
export type Application = z.infer<typeof Application>

/** Someone on an application, as a list names them: where their ID check is, and none of their personal details. */
const PersonSummary = ApplicationPerson.pick({
  id: true,
  firstName: true,
  lastName: true,
  roles: true,
  ownership: true,
  isYou: true,
  idCheck: true,
  idCheckChangedAt: true,
})
export type PersonSummary = z.infer<typeof PersonSummary>

export const ApplicationSummary = Application.pick({
  id: true,
  reference: true,
  entityName: true,
  kind: true,
  status: true,
  startedAt: true,
  sectionsFinishedAt: true,
  submittedAt: true,
  reviewStartedAt: true,
  infoRequestedAt: true,
  decidedAt: true,
  reviewer: true,
  rejectionReason: true,
  sections: true,
  requests: true,
  contact: true,
})
  .extend({
    people: z.array(PersonSummary),
    identityCheck: IdentityCheck.describe('The signed-in user’s own check, as `Identity.check`.'),
  })
  .describe('An application as a list shows it: how far it is and who it waits on, without its answers.')
export type ApplicationSummary = z.infer<typeof ApplicationSummary>

/** The longest name a client can type for an entity: Companies House's limit, so any registered name fits. */
export const ENTITY_NAME_MAX = 160

export const ApplicationUpdate = z
  .strictObject({
    entityName: z
      .string()
      .trim()
      // A pasted name can bring line breaks with it.
      .overwrite((name) => name.replace(/\s+/g, ' '))
      .min(1, 'Enter a name for the entity')
      .max(ENTITY_NAME_MAX, `Keep the name to ${ENTITY_NAME_MAX} characters`)
      .describe(
        'While `draft` only. Company details never replaces a name given here, except “New entity”, which means it has none yet.',
      ),
  })
  .describe('What a client can change on an application itself. Any other field is refused, never ignored.')
