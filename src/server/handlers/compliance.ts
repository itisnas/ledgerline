import { endpoints, type CaseFile, type FieldCheck, type Me, type QueueItem } from '@/contract'
import { assigned, claimed, isLead } from '@/domain/compliance/assignment'
import { bySubmission, isSubmitted, queueItem } from '@/domain/compliance/queue'
import { checksRefusal, unknownFields, withChecks, type Refusal } from '@/domain/compliance/review'
import { latency, route, routeWithBody } from '../http'
import { staffOnly } from '../guards'
import { problem } from '../responses'
import { allApplications, published, storeApplication } from '../store/applications'
import type { StoredApplication } from '../store/db'
import { registeredCompany } from '../seeds/companies-house'
import { reviewOf, storeChecks } from '../store/reviews'
import { currentUser, reviewers } from '../store/users'

/** Runs `then` for compliance staff with a submitted application; otherwise answers why not. */
function withCase(id: string, then: (reviewer: Me, application: StoredApplication) => Response | QueueItem | CaseFile) {
  const refused = staffOnly()
  if (refused) return refused

  const reviewer = currentUser()
  if (!reviewer) throw new Error('staffOnly let a signed-out user through')

  const application = allApplications().find((candidate) => candidate.id === id)
  if (!application || !isSubmitted(application)) return problem(404, 'No such application')

  return then(reviewer, application)
}

/** Stores the case as changed, on both sides, and answers with it as the queue lists it. */
function storeCase(changed: StoredApplication) {
  const stored = storeApplication(changed.id, () => changed)
  if (!isSubmitted(stored)) throw new Error(`${changed.id} left the queue while being stored`)

  return queueItem(stored, reviewOf(changed.id))
}

/** Staff see the application without its owner's account, and its company as the register has it. */
function caseFile(application: StoredApplication): CaseFile {
  const shown = published(application)
  if (!isSubmitted(shown)) throw new Error(`${application.id} is open in the workspace but was never submitted`)

  const review = reviewOf(application.id)

  return {
    item: queueItem(shown, review),
    application: shown,
    checks: review.checks,
    register: registeredCompany(application.companyDetails.companyNumber),
  }
}

const CHECKS_REFUSED: Record<Refusal, { status: number; title: string }> = {
  'not yours': { status: 403, title: 'Claim this case to verify and flag it' },
  decided: { status: 409, title: 'This case is decided' },
}

function recordChecks(reviewer: Me, application: StoredApplication, checks: FieldCheck[]) {
  const refusal = checksRefusal(application, reviewer.name)
  if (refusal) return problem(CHECKS_REFUSED[refusal].status, CHECKS_REFUSED[refusal].title)

  const unknown = unknownFields(application, checks)
  if (unknown.length) return problem(400, `No such field: ${unknown.join(', ')}`)

  storeChecks(application.id, withChecks(reviewOf(application.id).checks, checks))

  return caseFile(application)
}

function claim(reviewer: Me, application: StoredApplication) {
  const result = claimed(application, reviewer.name, new Date().toISOString())
  if (result === 'decided') return problem(409, 'This case is decided')
  if (result === 'taken') return problem(409, 'Someone has already claimed this case')

  return storeCase(result)
}

const isReviewer = (name: string) => reviewers().some((reviewer) => reviewer.name === name)

function assign(lead: Me, application: StoredApplication, to: string) {
  if (!isLead(lead.title)) return problem(403, 'Only a compliance lead can assign cases')
  if (!isReviewer(to)) return problem(422, `${to} isn’t on the compliance team`)

  const result = assigned(application, to, new Date().toISOString())
  if (result === 'decided') return problem(409, 'This case is decided')

  return storeCase(result)
}

export const complianceHandlers = [
  // The overview's and the queue's critical data.
  route(endpoints.complianceQueue, async () => {
    await latency('critical')

    const refused = staffOnly()
    if (refused) return refused

    return allApplications()
      .map(published)
      .filter(isSubmitted)
      .map((application) => queueItem(application, reviewOf(application.id)))
      .sort(bySubmission)
  }),

  route(endpoints.complianceCase, async ({ id }) => {
    await latency('critical')

    return withCase(id, (_reviewer, application) => caseFile(application))
  }),

  routeWithBody(endpoints.checkFields, async ({ checks }, { id }) => {
    await latency()

    return withCase(id, (reviewer, application) => recordChecks(reviewer, application, checks))
  }),

  route(endpoints.complianceReviewers, async () => {
    await latency()

    return staffOnly() ?? reviewers()
  }),

  route(endpoints.claimApplication, async ({ id }) => {
    await latency()

    return withCase(id, claim)
  }),

  routeWithBody(endpoints.assignApplication, async ({ reviewer }, { id }) => {
    await latency()

    return withCase(id, (lead, application) => assign(lead, application, reviewer))
  }),
]
