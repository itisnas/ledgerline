import { z } from 'zod'
import { Country } from './onboarding.ts'
import { DocumentExpiry, IsoDateTime, Liveness, Version } from './shared.ts'

export const IdCheckStatus = z.enum(['not_sent', 'link_sent', 'in_progress', 'verified', 'failed'])
export type IdCheckStatus = z.infer<typeof IdCheckStatus>
export const ID_CHECK_STATUS = IdCheckStatus.enum

export const PersonRole = z.enum(['director', 'proprietor', 'partner', 'owner', 'signatory'])
export type PersonRole = z.infer<typeof PersonRole>
export const PERSON_ROLE = PersonRole.enum

/** An owner holds at least this share; anyone with less isn't asked about (spec: people). */
export const OWNER_MIN_PERCENT = 25

export const PersonDetails = z
  .object({
    roles: z.array(PersonRole).describe('At least one.'),
    firstName: z.string(),
    lastName: z.string(),
    dateOfBirth: z.string().describe('A date, e.g. "1990-01-19"; empty until entered.'),
    nationality: Country.optional(),
    email: z.string().describe('Where their ID check link goes.'),
    mobileCode: z.string().describe('The dialling code, e.g. "+44".'),
    mobileNumber: z.string(),
    homeAddress: z.string(),
    ownership: z.number().optional().describe(`Owners only: the percentage they hold, ${OWNER_MIN_PERCENT} to 100.`),
  })
  .describe('One person’s details, as the add-person drawer sends them. Each rule broken is a 422 on its field.')
export type PersonDetails = z.infer<typeof PersonDetails>

export const ApplicationPerson = PersonDetails.extend({
  id: z.string(),
  version: Version,
  isYou: z.boolean().describe('The signed-in user, who verifies their own identity in Section 5.'),
  idCheck: IdCheckStatus,
  idCheckChangedAt: IsoDateTime.optional().describe(
    'When the ID check last moved: the link sent, the check started or finished.',
  ),
  idCheckProblem: z.string().optional().describe('Why a failed check failed, e.g. "Photo didn’t match the ID".'),
  liveness: Liveness.optional(),
  documentExpiresOn: DocumentExpiry.optional(),
})

export type ApplicationPerson = z.infer<typeof ApplicationPerson>

/** How long a person takes to finish their ID check after the link is sent, at normal time speed (spec: people). */
export const ID_CHECK_SECONDS = 15
