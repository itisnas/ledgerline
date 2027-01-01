// What saving each onboarding section, or a new name, does to its application, and to the entity it's for.
// The sections' own rules (what applies, what's missing, their status) live in their modules;
// this is the one place that puts a section's result into the whole application.
import {
  DETAILS_SOURCE,
  type Application,
  type ApplicationStatus,
  type BusinessProfileAnswers,
  type CompanyDetailsAnswers,
  type DeclarationsAnswers,
  type DocumentsAnswers,
  type Entity,
  type EntityStatus,
  type EntityTypeAnswers,
  type RegisteredCompany,
} from '@/contract'
import { NEW_ENTITY, withSectionStatus } from './applications'
import { applicableBusinessProfile, businessProfileStatus } from './business-profile'
import { applicableCompanyDetails, companyDetailsStatus, registeredDetails } from './company-details'
import { applicableDeclarations, declarationsStatus } from './declarations'
import { applicableDocuments, datedDocuments, documentsStatus } from './documents'
import { applicableAnswers, completeEntityType, completeKind, entityTypeStatus } from './entity-type'
import { identityStatus, type TrackedIdentity } from './identity'
import { peopleStatus } from './people'

/** Saving Documents: those on the entity type's checklist, each with its date, and the section's status. */
export function withDocuments<A extends Application>(application: A, answers: DocumentsAnswers): A {
  const documents = applicableDocuments(datedDocuments(answers, application.documents), application.kind)

  return withSectionStatus({ ...application, documents }, 'Documents', documentsStatus(documents, application.kind))
}

/** The application with new people, and the People section's status that follows from them. */
export function withPeople<A extends Application>(application: A, people: A['people']): A {
  return withSectionStatus({ ...application, people }, 'People', peopleStatus(people, application.entityType.business))
}

/**
 * Saving Entity type: the answers that apply, the kind they make, and the section's status. The business sets the role
 * People needs and the kind sets the Documents checklist, so both are saved again against them.
 */
export function withEntityType<A extends Application>(application: A, answers: EntityTypeAnswers): A {
  const entityType = applicableAnswers(answers)

  const saved = withSectionStatus(
    { ...application, entityType, kind: completeKind(entityType) },
    'Entity type',
    entityTypeStatus(entityType),
  )

  return withDocuments(withPeople(saved, saved.people), saved.documents)
}

/** The application under the name the client typed. Its entity follows, and Company details leaves it alone. */
export function withName<A extends Application>(application: A, entityName: string): A {
  return { ...application, entityName }
}

/** The answers with the register's details over them, when the company was picked from it. */
function withRegister(
  answers: CompanyDetailsAnswers,
  registered: RegisteredCompany | undefined,
): CompanyDetailsAnswers {
  if (answers.source !== DETAILS_SOURCE.companies_house || !registered) return answers

  return { ...answers, ...registeredDetails(registered) }
}

/**
 * Saving Company details: the answers that apply and the section's status. Picked from Companies House,
 * the company must be on the register, and its details are the register's. A new entity takes its name from them.
 */
export function withCompanyDetails<A extends Application>(
  application: A,
  answers: CompanyDetailsAnswers,
  registered: RegisteredCompany | undefined,
): A | 'not on the register' {
  if (answers.source === DETAILS_SOURCE.companies_house && !registered) return 'not on the register'

  const companyDetails = applicableCompanyDetails(withRegister(answers, registered))

  const name = companyDetails.tradingName ?? companyDetails.legalName
  const entityName = name && application.entityName === NEW_ENTITY ? name : application.entityName

  return withSectionStatus(
    { ...application, companyDetails, entityName },
    'Company details',
    companyDetailsStatus(companyDetails),
  )
}

/** Saving Business profile: the answers that apply and the section's status. */
export function withBusinessProfile<A extends Application>(application: A, answers: BusinessProfileAnswers): A {
  const businessProfile = applicableBusinessProfile(answers)

  return withSectionStatus(
    { ...application, businessProfile },
    'Business profile',
    businessProfileStatus(businessProfile),
  )
}

/** Your identity check, and the Verify your identity status that follows from it. */
export function withIdentity<A extends Application>(application: A, identity: TrackedIdentity): A {
  return withSectionStatus({ ...application, identity }, 'Verify your identity', identityStatus(identity))
}

/** Saving Declarations: the three confirmations, and the section's status. */
export function withDeclarations<A extends Application>(application: A, answers: DeclarationsAnswers): A {
  const declarations = applicableDeclarations(answers)

  return withSectionStatus(
    { ...application, declarations },
    'Declarations and review',
    declarationsStatus(declarations),
  )
}

/** The entity's status for each of its application's. An approved application's entity is live. */
const ENTITY_STATUS: Record<ApplicationStatus, EntityStatus> = {
  Draft: 'Draft',
  Submitted: 'Submitted',
  'In review': 'In review',
  'More information needed': 'More information needed',
  // Active once its accounts open (server: settleActivations).
  Approved: 'Approved',
  Rejected: 'Rejected',
}

/**
 * An entity takes its application's name, type and status whenever the application is saved, so the two never disagree.
 */
export function matchingEntity<E extends Entity>(entity: E, application: Application): E {
  return {
    ...entity,
    name: application.entityName,
    type: completeEntityType(application.entityType),
    status: ENTITY_STATUS[application.status],
  }
}
