import {
  COMPANY_SEARCH_MIN,
  endpoints,
  type BusinessProfileAnswers,
  type CompanyDetailsAnswers,
  type EntityTypeAnswers,
} from '@/contract'
import { isDraft, NEW_ENTITY } from '@/domain/onboarding/applications'
import { searchRegister } from '@/domain/onboarding/company-details'
import {
  withBusinessProfile,
  withCompanyDetails,
  withEntityType,
  withName,
} from '@/domain/onboarding/application-saves'
import { route, routeWithBody, routeWithQuery } from '../http'
import { latency } from '../latency'
import { problem } from '../responses'
import { COMPANIES_HOUSE, registeredCompany } from '../seeds/companies-house'
import { applicationsOf, published, saveSection, startDraft, summaryOf } from '../store/applications'
import type { StoredApplication } from '../store/db'
import { withApplication, withEditable, withUser } from '../guards'
import { saveAnswers } from '../versions'

function rename(application: StoredApplication, entityName: string) {
  if (!isDraft(application))
    return problem(409, 'Already sent to compliance', { detail: 'Only a Draft can be renamed.' })

  return saveSection(application.id, (stored) => withName(stored, entityName))
}

const saveEntityType = (application: StoredApplication, answers: EntityTypeAnswers, seen: number) =>
  saveAnswers(application, { section: 'Entity type', seen, saved: withEntityType(application, answers) })

const NOT_REGISTERED = 'That company isn’t on the Companies House register'

function saveCompanyDetails(application: StoredApplication, answers: CompanyDetailsAnswers, seen: number) {
  const saved = withCompanyDetails(application, answers, registeredCompany(answers.companyNumber))
  if (saved === 'not on the register')
    return problem(422, NOT_REGISTERED, { errors: { companyNumber: NOT_REGISTERED } })

  return saveAnswers(application, { section: 'Company details', seen, saved })
}

const saveBusinessProfile = (application: StoredApplication, answers: BusinessProfileAnswers, seen: number) =>
  saveAnswers(application, { section: 'Business profile', seen, saved: withBusinessProfile(application, answers) })

export const applicationHandlers = [
  // The Applications page's critical data, so it answers at critical speed.
  route(endpoints.applications, async () => {
    await latency('critical')

    return withUser((user) => applicationsOf(user.id).map(summaryOf))
  }),

  // The application overview's critical data.
  route(endpoints.application, async ({ id }) => {
    await latency('critical')

    return withApplication(id, published)
  }),

  routeWithBody(endpoints.updateApplication, async ({ entityName }, { id }) => {
    await latency()

    return withEditable(id, (application) => rename(application, entityName))
  }),

  routeWithBody(endpoints.saveEntityType, async (answers, { id }, seen) => {
    await latency()

    return withEditable(id, (application) => saveEntityType(application, answers, seen))
  }),

  routeWithBody(endpoints.saveCompanyDetails, async (answers, { id }, seen) => {
    await latency()

    return withEditable(id, (application) => saveCompanyDetails(application, answers, seen))
  }),

  routeWithBody(endpoints.saveBusinessProfile, async (answers, { id }, seen) => {
    await latency()

    return withEditable(id, (application) => saveBusinessProfile(application, answers, seen))
  }),

  routeWithQuery(endpoints.searchCompaniesHouse, async ({ q }) => {
    await latency()

    return withUser(() => {
      const found = searchRegister(COMPANIES_HOUSE, q)

      return found === 'too short' ? problem(400, `Type at least ${COMPANY_SEARCH_MIN} letters to search`) : found
    })
  }),

  route(endpoints.startApplication, async () => {
    await latency()

    return withUser((user) =>
      user.kind === 'client'
        ? published(startDraft(user.id, NEW_ENTITY))
        : problem(403, 'Only clients can start an application'),
    )
  }),
]
