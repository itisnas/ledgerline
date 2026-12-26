import {
  COMPANY_SEARCH_MIN,
  endpoints,
  type BusinessProfileAnswers,
  type CompanyDetailsAnswers,
  type EntityTypeAnswers,
} from '@/contract'
import { NEW_ENTITY } from '@/domain/onboarding/applications'
import { searchRegister } from '@/domain/onboarding/company-details'
import { withBusinessProfile, withCompanyDetails, withEntityType } from '@/domain/onboarding/application-saves'
import { latency, route, routeWithBody } from '../http'
import { problem } from '../responses'
import { COMPANIES_HOUSE, registeredCompany } from '../seeds/companies-house'
import { applicationsOf, published, saveSection, startDraft } from '../store/applications'
import type { StoredApplication } from '../store/db'
import { currentUser } from '../store/users'
import { signedOut, withEditable } from '../guards'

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

  route(endpoints.searchCompaniesHouse, async ({ q }) => {
    await latency()

    if (!currentUser()) return signedOut()

    const found = searchRegister(COMPANIES_HOUSE, q)

    return found === 'too short' ? problem(400, `Type at least ${COMPANY_SEARCH_MIN} letters to search`) : found
  }),

  route(endpoints.startApplication, async () => {
    await latency()

    const user = currentUser()
    if (!user) return signedOut()
    if (user.kind !== 'client') return problem(403, 'Only clients can start an application')

    return published(startDraft(user.id, NEW_ENTITY))
  }),
]
