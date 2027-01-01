import { z } from 'zod'
import {
  ID_CHECK_STATUS,
  SECTION_STATUS,
  BUSINESS_KIND,
  OWNER_MIN_PERCENT,
  PERSON_ROLE,
  PersonRole,
  type Application,
  type ApplicationPerson,
  type BusinessKind,
  type PersonDetails,
  type SectionStatus,
} from '@/contract'
import type { FieldProblem } from '../field-problem'

export type PersonField = keyof PersonDetails

/** A rule, given the details and the roles their business offers. */
type Check = { field: PersonField; message: string; fails: (details: PersonDetails, offered: PersonRole[]) => boolean }

const isBlank = (value: string) => value.trim() === ''
const isOwner = (details: PersonDetails) => details.roles.includes(PERSON_ROLE.owner)
const isEmail = (value: string) => z.email().safeParse(value.trim()).success

/** A real date, e.g. "1990-01-19", before today. */
function isPastDate(value: string) {
  if (!z.iso.date().safeParse(value).success) return false

  return Date.parse(value) < Date.now()
}

function holdsOwnersShare({ ownership }: PersonDetails) {
  return ownership !== undefined && ownership >= OWNER_MIN_PERCENT && ownership <= 100
}

const COMPANY_ROLES: PersonRole[] = [PERSON_ROLE.director, PERSON_ROLE.owner, PERSON_ROLE.signatory]

/** The roles a person can hold in each kind of business. The first is the one People can't be complete without. */
const ROLES: Record<BusinessKind, PersonRole[]> = {
  private_limited_company: COMPANY_ROLES,
  public_limited_company: COMPANY_ROLES,
  llp_or_partnership: [PERSON_ROLE.partner, PERSON_ROLE.owner, PERSON_ROLE.signatory],
  sole_trader: [PERSON_ROLE.proprietor, PERSON_ROLE.signatory],
  fintech: COMPANY_ROLES,
  fund_or_holding_company: COMPANY_ROLES,
}

/** The roles on offer. Before the business is chosen, a company's. */
export const rolesFor = (business: BusinessKind | undefined) => ROLES[business ?? BUSINESS_KIND.private_limited_company]

/** Every rule a person's details must meet, in the order the drawer asks them. */
const CHECKS: Check[] = [
  { field: 'roles', message: 'Choose at least one role', fails: (d) => d.roles.length === 0 },
  {
    field: 'roles',
    message: 'Choose only the roles this business has',
    fails: (d, offered) => d.roles.some((role) => !offered.includes(role)),
  },
  {
    field: 'ownership',
    message: `Enter the share they own, from ${OWNER_MIN_PERCENT}% to 100%`,
    fails: (d) => isOwner(d) && !holdsOwnersShare(d),
  },
  { field: 'firstName', message: 'Enter their first name', fails: (d) => isBlank(d.firstName) },
  { field: 'lastName', message: 'Enter their last name', fails: (d) => isBlank(d.lastName) },
  {
    field: 'dateOfBirth',
    message: 'Enter their date of birth, which must be in the past',
    fails: (d) => !isPastDate(d.dateOfBirth),
  },
  { field: 'nationality', message: 'Choose their nationality', fails: (d) => !d.nationality },
  { field: 'email', message: 'Enter an email address, like name@example.com', fails: (d) => !isEmail(d.email) },
  { field: 'mobileNumber', message: 'Enter their mobile number', fails: (d) => isBlank(d.mobileNumber) },
  { field: 'homeAddress', message: 'Enter their home address', fails: (d) => isBlank(d.homeAddress) },
]

/** What a person's details still need before they can be saved to a business of this kind. */
export function personProblems(
  details: PersonDetails,
  business: BusinessKind | undefined,
): FieldProblem<PersonField>[] {
  const offered = rolesFor(business)

  return CHECKS.filter((check) => check.fails(details, offered)).map(({ field, message }) => ({ field, message }))
}

/** The details as they are kept: trimmed, roles in the contract's order, and a share for owners only. */
export function applicablePerson(details: PersonDetails): PersonDetails {
  const { ownership, ...rest } = details

  return {
    ...rest,
    roles: PersonRole.options.filter((role) => details.roles.includes(role)),
    firstName: details.firstName.trim(),
    lastName: details.lastName.trim(),
    email: details.email.trim(),
    mobileNumber: details.mobileNumber.trim(),
    homeAddress: details.homeAddress.trim(),
    ...(isOwner(details) && { ownership }),
  }
}

export const personName = (person: { firstName: string; lastName: string }) => `${person.firstName} ${person.lastName}`

/** The client who filled the application in, as compliance addresses them. */
export function clientName(application: Application) {
  const you = application.people.find((person) => person.isYou)

  return you ? personName(you) : 'the client'
}

/** Everyone's declared shares added up. Only owners have one. */
export function ownershipTotal(people: readonly PersonDetails[]) {
  return people.reduce((total, person) => total + (person.ownership ?? 0), 0)
}

/**
 * Complete once someone holds the business's lead role (a company's director, a sole trader's proprietor, a
 * partnership's partner), no more than 100% is owned, and everyone but you is verified (you verify in Section 5).
 */
export function peopleStatus(people: readonly ApplicationPerson[], business: BusinessKind | undefined): SectionStatus {
  if (people.length === 0) return SECTION_STATUS.not_started

  const [leadRole] = rolesFor(business)
  const hasLead = people.some((person) => person.roles.includes(leadRole))
  const othersVerified = people.every((person) => person.isYou || person.idCheck === ID_CHECK_STATUS.verified)

  return hasLead && othersVerified && ownershipTotal(people) <= 100
    ? SECTION_STATUS.complete
    : SECTION_STATUS.in_progress
}
