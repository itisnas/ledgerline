import { applicableBusinessProfile, businessProfileStatus } from '@/api/business-profile'
import { applicableCompanyDetails, companyDetailsStatus, registeredDetails } from '@/api/company-details'
import {
  COMPANY_SEARCH_LIMIT,
  COMPANY_SEARCH_MIN,
  endpoints,
  type Application,
  type ApplicationStatus,
  type BusinessProfileAnswers,
  type CompanyDetailsAnswers,
  type EntityTypeAnswers,
  type RegisteredCompany,
  type SectionName,
  type SectionStatus,
} from '@/api/contract'
import { applicableAnswers, completeEntityType, completeKind, entityTypeStatus } from '@/api/entity-type'
import { read, write, type StoredEntity } from '../db'
import { latency, route, routeWithBody } from '../http'
import { problem } from '../responses'
import { newApplication, newReference, type StoredApplication } from '../seed-applications'
import { COMPANIES_HOUSE, registeredCompany } from '../seed-companies-house'
import { currentUser, signedOut } from './session'

function withoutOwner({ userId: _owner, ...application }: StoredApplication): Application {
  return application
}

export function applicationsOf(userId: string) {
  return read().applications.filter((application) => application.userId === userId)
}

/** A new entity and its Draft application, sharing one id. It has no type until the Entity type section is done. */
export function startDraft(userId: string, name: string) {
  const now = new Date().toISOString()
  const entity: StoredEntity = { id: crypto.randomUUID(), name, status: 'Draft', role: 'Administrator', updatedAt: now, userId }
  const application = newApplication({ id: entity.id, reference: newReference(now), entityName: name, userId, startedAt: now })
  write((db) => {
    db.entities.push(entity)
    db.applications.push(application)
  })
  return application
}

/** The client can change its answers until it submits, and again when compliance sends something back. */
const EDITABLE: ApplicationStatus[] = ['Draft', 'More information needed']

/** The signed-in user's application, if they may change it now; otherwise the response that says why not. */
function editableApplication(id: string): StoredApplication | Response {
  const user = currentUser()
  if (!user) return signedOut()
  const application = applicationsOf(user.id).find((candidate) => candidate.id === id)
  if (!application) return problem(404, 'No such application')
  if (!EDITABLE.includes(application.status)) return problem(409, 'This application can’t be changed now')
  return application
}

/** Changes an application and its entity together, marks it saved now, and answers with it as stored. */
function saveSection(id: string, change: (application: StoredApplication, entity: StoredEntity) => void) {
  write((db) => {
    const application = db.applications.find((candidate) => candidate.id === id)
    const entity = db.entities.find((candidate) => candidate.id === id)
    if (!application || !entity) throw new Error(`Application ${id} has no entity`)
    change(application, entity)
    application.savedAt = entity.updatedAt = new Date().toISOString()
  })
  const saved = read().applications.find((candidate) => candidate.id === id)
  if (!saved) throw new Error(`Application ${id} vanished while saving`)
  return withoutOwner(saved)
}

function setStatus(application: StoredApplication, name: SectionName, status: SectionStatus) {
  application.sections = application.sections.map((section) => (section.name === name ? { ...section, status } : section))
}

/** Stores the answers that apply, and what follows from them: the section's status, the kind and the entity's type. */
function saveEntityType(id: string, answers: EntityTypeAnswers) {
  const entityType = applicableAnswers(answers)
  return saveSection(id, (application, entity) => {
    application.entityType = entityType
    application.kind = completeKind(entityType)
    setStatus(application, 'Entity type', entityTypeStatus(entityType))
    entity.type = completeEntityType(entityType)
  })
}

/**
 * Stores the answers that apply and the section's status. Picked from Companies House, the registered
 * details are the register's. A new entity is named "New entity" until this gives it one.
 */
const NEW_ENTITY = 'New entity'

function saveCompanyDetails(id: string, answers: CompanyDetailsAnswers) {
  const picked = answers.source === 'Companies House' ? registeredCompany(answers.companyNumber) : undefined
  if (answers.source === 'Companies House' && !picked) {
    const message = 'That company isn’t on the Companies House register'
    return problem(422, message, { errors: { companyNumber: message } })
  }
  const companyDetails = applicableCompanyDetails({ ...answers, ...(picked && registeredDetails(picked)) })
  const name = companyDetails.tradingName ?? companyDetails.legalName
  return saveSection(id, (application, entity) => {
    application.companyDetails = companyDetails
    setStatus(application, 'Company details', companyDetailsStatus(companyDetails))
    if (name && entity.name === NEW_ENTITY) application.entityName = entity.name = name
  })
}

function saveBusinessProfile(id: string, answers: BusinessProfileAnswers) {
  const businessProfile = applicableBusinessProfile(answers)
  return saveSection(id, (application) => {
    application.businessProfile = businessProfile
    setStatus(application, 'Business profile', businessProfileStatus(businessProfile))
  })
}

export const applicationHandlers = [
  // The Applications page's critical data, so it answers at critical speed.
  route(endpoints.applications, async () => {
    await latency('critical')
    const user = currentUser()
    if (!user) return signedOut()
    return applicationsOf(user.id).map(withoutOwner)
  }),

  // The application overview's critical data.
  route(endpoints.application, async ({ id }) => {
    await latency('critical')
    const user = currentUser()
    if (!user) return signedOut()
    const application = applicationsOf(user.id).find((candidate) => candidate.id === id)
    // Someone else's application is answered as missing, so ids can't be probed.
    if (!application) return problem(404, 'No such application')
    return withoutOwner(application)
  }),

  routeWithBody(endpoints.saveEntityType, async (answers, { id }) => {
    await latency()
    const application = editableApplication(id)
    return application instanceof Response ? application : saveEntityType(id, answers)
  }),

  routeWithBody(endpoints.saveCompanyDetails, async (answers, { id }) => {
    await latency()
    const application = editableApplication(id)
    return application instanceof Response ? application : saveCompanyDetails(id, answers)
  }),

  routeWithBody(endpoints.saveBusinessProfile, async (answers, { id }) => {
    await latency()
    const application = editableApplication(id)
    return application instanceof Response ? application : saveBusinessProfile(id, answers)
  }),

  route(endpoints.searchCompaniesHouse, async ({ q }) => {
    await latency()
    if (!currentUser()) return signedOut()
    const query = q.trim().toLowerCase()
    if (query.length < COMPANY_SEARCH_MIN) return problem(400, `Type at least ${COMPANY_SEARCH_MIN} letters to search`)
    const matches = (company: RegisteredCompany) => company.legalName.toLowerCase().includes(query) || company.companyNumber.startsWith(query)
    return COMPANIES_HOUSE.filter(matches).slice(0, COMPANY_SEARCH_LIMIT)
  }),

  route(endpoints.startApplication, async () => {
    await latency()
    const user = currentUser()
    if (!user) return signedOut()
    return withoutOwner(startDraft(user.id, NEW_ENTITY))
  }),
]
