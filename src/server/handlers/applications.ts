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

function rename(application: StoredApplication, entityName: string) {
  if (!isDraft(application))
    return problem(409, 'Already sent to compliance', { detail: 'Only a Draft can be renamed.' })

  return saveSection(application.id, (stored) => withName(stored, entityName))
}

const saveEntityType = (id: string, answers: EntityTypeAnswers) =>
  saveSection(id, (application) => withEntityType(application, answers))

const NOT_REGISTERED = 'That company isn’t on the Companies House register'

function saveCompanyDetails(id: string, application: StoredApplication, answers: CompanyDetailsAnswers) {
  const saved = withCompanyDetails(application, answers, registeredCompany(answers.companyNumber))
  if (saved === 'not on the register')
    return problem(422, NOT_REGISTERED, { errors: { companyNumber: NOT_REGISTERED } })

  return saveSection(id, () => saved)
}

const saveBusinessProfile = (id: string, answers: BusinessProfileAnswers) =>
  saveSection(id, (application) => withBusinessProfile(application, answers))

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

  routeWithBody(endpoints.saveEntityType, async (answers, { id }) => {
    await latency()

    return withEditable(id, () => saveEntityType(id, answers))
  }),

  routeWithBody(endpoints.saveCompanyDetails, async (answers, { id }) => {
    await latency()

    return withEditable(id, (application) => saveCompanyDetails(id, application, answers))
  }),

  routeWithBody(endpoints.saveBusinessProfile, async (answers, { id }) => {
    await latency()

    return withEditable(id, () => saveBusinessProfile(id, answers))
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
