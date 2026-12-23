import { endpoints, type Me, type QueueItem } from '@/contract'
import { assigned, claimed, isLead } from '@/domain/compliance/assignment'
import { bySubmission, isSubmitted, queueItem } from '@/domain/compliance/queue'
import { latency, route, routeWithBody } from '../http'
import { staffOnly } from '../guards'
import { problem } from '../responses'
import { allApplications, published, storeApplication } from '../store/applications'
import type { StoredApplication } from '../store/db'
import { reviewOf } from '../store/reviews'
import { currentUser, reviewers } from '../store/users'

/** Runs `then` for compliance staff with a submitted application; otherwise answers why not. */
function withCase(id: string, then: (reviewer: Me, application: StoredApplication) => Response | QueueItem) {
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
