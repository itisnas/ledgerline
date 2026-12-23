import { z } from 'zod'
import {
  OWNER_MIN_PERCENT,
  PersonRole,
  type Application,
  type ApplicationPerson,
  type PersonDetails,
  type SectionStatus,
} from '@/contract'
import type { FieldProblem } from '../field-problem'

export type PersonField = keyof PersonDetails

type Check = { field: PersonField; message: string; fails: (details: PersonDetails) => boolean }

const isBlank = (value: string) => value.trim() === ''
const isOwner = (details: PersonDetails) => details.roles.includes('Owner')
const isEmail = (value: string) => z.email().safeParse(value.trim()).success

/** A real date, e.g. "1990-01-19", before today. */
function isPastDate(value: string) {
  if (!z.iso.date().safeParse(value).success) return false

  return Date.parse(value) < Date.now()
}

function holdsOwnersShare({ ownership }: PersonDetails) {
  return ownership !== undefined && ownership >= OWNER_MIN_PERCENT && ownership <= 100
}

/** Every rule a person's details must meet, in the order the drawer asks them. */
const CHECKS: Check[] = [
  { field: 'roles', message: 'Choose at least one role', fails: (d) => d.roles.length === 0 },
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

/** What a person's details still need before they can be saved. */
export function personProblems(details: PersonDetails): FieldProblem<PersonField>[] {
  return CHECKS.filter((check) => check.fails(details)).map(({ field, message }) => ({ field, message }))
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
 * Complete once there's a director, no more than 100% is owned, and everyone but you is verified (you verify in
 * Section 5).
 */
export function peopleStatus(people: readonly ApplicationPerson[]): SectionStatus {
  if (people.length === 0) return 'Not started'

  const hasDirector = people.some((person) => person.roles.includes('Director'))
  const othersVerified = people.every((person) => person.isYou || person.idCheck === 'Verified')

  return hasDirector && othersVerified && ownershipTotal(people) <= 100 ? 'Complete' : 'In progress'
}
