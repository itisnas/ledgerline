import { applicableBusinessProfile, businessProfileStatus } from '@/domain/business-profile'
import { applicableCompanyDetails, companyDetailsStatus, registeredDetails } from '@/domain/company-details'
import {
  COMPANY_SEARCH_LIMIT,
  COMPANY_SEARCH_MIN,
  endpoints,
  type BusinessProfileAnswers,
  type CompanyDetailsAnswers,
  type EntityTypeAnswers,
  type RegisteredCompany,
} from '@/contract'
import { applicableAnswers, completeEntityType, completeKind, entityTypeStatus } from '@/domain/entity-type'
import { write, type StoredEntity } from '../db'
import { latency, route, routeWithBody } from '../http'
import { problem } from '../responses'
import { newApplication, newReference } from '../seed-applications'
import { COMPANIES_HOUSE, registeredCompany } from '../seed-companies-house'
import { applicationsOf, editableApplication, published, saveSection, setStatus } from './application-store'
import { currentUser, signedOut } from './session'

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
    return applicationsOf(user.id).map(published)
  }),

  // The application overview's critical data.
  route(endpoints.application, async ({ id }) => {
    await latency('critical')
    const user = currentUser()
    if (!user) return signedOut()
    const application = applicationsOf(user.id).find((candidate) => candidate.id === id)
    // Someone else's application is answered as missing, so ids can't be probed.
    if (!application) return problem(404, 'No such application')
    return published(application)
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
    return published(startDraft(user.id, NEW_ENTITY))
  }),
]
