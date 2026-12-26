import { SectionName, type Application, type FieldCheck, type FieldRef } from '@/contract'
import type { PhoneAnswer, WhoTheyAre } from './field-names'
import { reviewFields, sameField } from './review'

/** What one of a section's fields holds in an application, as the client answered it. */
type ReadAnswer = (application: Application, field: string) => unknown

/** A person's detail, or what the reviewer reads as their "details" row: name, roles, share and contacts. */
const personValue: ReadAnswer = ({ people }, field) => {
  const [personId, detail] = field.split('.')
  const person = people.find((candidate) => candidate.id === personId)
  if (!person) return undefined

  const { firstName, lastName, roles, ownership, email, mobileCode, mobileNumber } = person
  const whoTheyAre: Record<WhoTheyAre, unknown> = {
    firstName,
    lastName,
    roles,
    ownership,
    email,
    mobileCode,
    mobileNumber,
  }
  const answers: Record<string, unknown> = { ...person, details: whoTheyAre }

  return answers[detail]
}

/** What each of a section's fields holds, as the client gave it: the reviewer's rows are drawn from these. */
const ANSWER_OF: Record<SectionName, ReadAnswer> = {
  'Entity type': ({ kind, entityType }, field) => {
    const answers: Record<string, unknown> = { ...entityType, kind }

    return answers[field]
  },
  'Company details': ({ companyDetails }, field) => {
    const { phoneCode, phoneNumber } = companyDetails
    const phone: Record<PhoneAnswer, unknown> = { phoneCode, phoneNumber }
    const answers: Record<string, unknown> = { ...companyDetails, phone }

    return answers[field]
  },
  'Business profile': ({ businessProfile }, field) => {
    const answers: Record<string, unknown> = businessProfile

    return answers[field]
  },
  People: personValue,
  'Verify your identity': ({ identity }, field) => {
    const answers: Record<string, unknown> = {
      document: [identity.document, identity.selfieAt],
      check: [identity.check, identity.checkProblem],
    }

    return answers[field]
  },
  Documents: ({ documents }, field) => {
    const answers: Record<string, unknown> = documents

    return answers[field]
  },
  'Declarations and review': ({ declarations }, field) => {
    const answers: Record<string, unknown> = declarations

    return answers[field]
  },
}

const sameValue = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** The fields whose answer the client changed between `before` and `after`, in the reviewer's order. */
export function changedFields(before: Application, after: Application): FieldRef[] {
  return SectionName.options.flatMap((section) =>
    reviewFields(after, section)
      .filter((field) => !sameValue(ANSWER_OF[section](before, field), ANSWER_OF[section](after, field)))
      .map((field) => ({ section, field })),
  )
}

/** The checks still standing once the client changed `changes`: those fields are reviewed again. */
export const withoutChecksOn = (checks: FieldCheck[], changes: FieldRef[]) =>
  checks.filter((check) => !changes.some((change) => sameField(check, change)))
