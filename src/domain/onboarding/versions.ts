// Each section's answers, and each person's details, have a version that goes up when they change, so a save can tell
// whether it has seen the newest.
import {
  BusinessProfileAnswers,
  CompanyDetailsAnswers,
  DeclarationsAnswers,
  DocumentsAnswers,
  EntityTypeAnswers,
  IdentityAnswers,
  PersonDetails,
  type Application,
  type ApplicationPerson,
  type SectionName,
} from '@/contract'

/**
 * What the client answers in each section. Parsed, which leaves out what the backend adds (how a check went) and puts
 * the answers in one order, so two sets compare as text.
 */
const ANSWERS: Record<SectionName, (application: Application) => unknown> = {
  'Entity type': ({ entityType }) => EntityTypeAnswers.parse(entityType),
  'Company details': ({ companyDetails }) => CompanyDetailsAnswers.parse(companyDetails),
  'Business profile': ({ businessProfile }) => BusinessProfileAnswers.parse(businessProfile),
  People: ({ people }) => people.map((person) => [person.id, PersonDetails.parse(person)]),
  'Verify your identity': ({ identity }) => IdentityAnswers.parse(identity),
  Documents: ({ documents }) => DocumentsAnswers.parse(documents),
  'Declarations and review': ({ declarations }) => DeclarationsAnswers.parse(declarations),
}

const differ = (one: unknown, other: unknown) => JSON.stringify(one) !== JSON.stringify(other)

const sectionChanged = (section: SectionName, before: Application, after: Application) =>
  differ(ANSWERS[section](before), ANSWERS[section](after))

const detailsChanged = (before: PersonDetails, after: PersonDetails) =>
  differ(PersonDetails.parse(before), PersonDetails.parse(after))

/** The version of a section's answers. */
export function versionOf({ sections }: Pick<Application, 'sections'>, section: SectionName) {
  const found = sections.find(({ name }) => name === section)
  if (!found) throw new Error(`The application has no ${section} section`)

  return found.version
}

/** The application after a save, with the version up on every section and person the save changed. */
export function withNewVersions<A extends Application>(before: A, after: A): A {
  const changedPerson = (person: ApplicationPerson) => {
    const was = before.people.find(({ id }) => id === person.id)

    return was !== undefined && detailsChanged(was, person)
  }

  return {
    ...after,
    sections: after.sections.map((section) =>
      sectionChanged(section.name, before, after) ? { ...section, version: section.version + 1 } : section,
    ),
    people: after.people.map((person) => (changedPerson(person) ? { ...person, version: person.version + 1 } : person)),
  }
}

/** A save, as the version of the answers its sender has seen, and what is stored before and after it. */
type Save<Stored, After = Stored> = { seen: number; before: Stored; after: After }

/**
 * Whether a save would overwrite answers its sender hasn't seen. Bringing the answers already stored overwrites nothing:
 * that is a save sent again after its reply was lost.
 */
export const overwritesSection = (section: SectionName, { seen, before, after }: Save<Application>) =>
  seen !== versionOf(before, section) && sectionChanged(section, before, after)

/** The same for a person's details. They have no `after` when they are being taken off. */
export const overwritesPerson = ({ seen, before, after }: Save<ApplicationPerson, ApplicationPerson | undefined>) =>
  seen !== before.version && (after === undefined || detailsChanged(before, after))
