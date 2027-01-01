import { PROBLEM_CODE, endpoints } from '@/contract'
import { matchingEntries, peopleIn } from '@/domain/compliance/audit-log'
import { bySubmission, isSubmitted, queueItem } from '@/domain/compliance/queue'
import { pageOf } from '@/domain/paging'
import { caseFile, withCase } from '../cases/case-file'
import { approve, reject, requestInfo } from '../cases/decision'
import { approveRequest, rejectRequest } from '../cases/requests'
import { addNote, assign, claim, overrideRisk, recordChecks, resolveHit } from '../cases/review'
import { withStaff } from '../guards'
import { route, routeWithBody, routeWithQuery } from '../http'
import { latency } from '../latency'
import { problem } from '../responses'
import { allApplications, published } from '../store/applications'
import { allAudit } from '../store/audit'
import { allRequests } from '../store/requests'
import { reviewOf, reviewWithHit } from '../store/reviews'
import { reviewers } from '../store/users'

export const complianceHandlers = [
  // The overview's and the queue's critical data.
  route(endpoints.complianceQueue, async () => {
    await latency('critical')

    return withStaff(() =>
      allApplications()
        .map(published)
        .filter(isSubmitted)
        .map((application) => queueItem(application, reviewOf(application.id)))
        .sort(bySubmission),
    )
  }),

  route(endpoints.complianceCase, async ({ id }) => {
    await latency('critical')

    return withCase(id, (_reviewer, application) => caseFile(application))
  }),

  routeWithBody(endpoints.checkFields, async ({ checks }, { id }) => {
    await latency()

    return withCase(id, (reviewer, application) => recordChecks(reviewer, application, checks))
  }),

  routeWithBody(endpoints.resolveHit, async (resolution, { id }) => {
    await latency()

    const review = reviewWithHit(id)
    if (!review) return withStaff(() => problem(PROBLEM_CODE.screening_hit_not_found))

    return withCase(review.applicationId, (reviewer, application) => resolveHit(reviewer, application, id, resolution))
  }),

  routeWithBody(endpoints.overrideRisk, async (override, { id }) => {
    await latency()

    return withCase(id, (lead, application) => overrideRisk(lead, application, override))
  }),

  routeWithBody(endpoints.requestInfo, async (body, { id }) => {
    await latency()

    return withCase(id, (reviewer, application) => requestInfo(reviewer, application, body))
  }),

  routeWithBody(endpoints.approveApplication, async (body, { id }) => {
    await latency()

    return withCase(id, (approver, application) => approve(approver, application, body))
  }),

  routeWithBody(endpoints.rejectApplication, async (body, { id }) => {
    await latency()

    return withCase(id, (reviewer, application) => reject(reviewer, application, body))
  }),

  routeWithBody(endpoints.addNote, async ({ text }, { id }) => {
    await latency()

    return withCase(id, (writer, application) => addNote(writer, application, text))
  }),

  routeWithQuery(endpoints.complianceAudit, async ({ page, pageSize, sort, ...filter }) => {
    await latency('critical')

    return withStaff(() => {
      const found = matchingEntries(allAudit(), filter)

      return pageOf(sort === 'at' ? found.toReversed() : found, { page, pageSize })
    })
  }),

  route(endpoints.complianceAuditPeople, async () => {
    await latency('critical')

    return withStaff(() => peopleIn(allAudit()))
  }),

  route(endpoints.complianceRequests, async () => {
    await latency('critical')

    return withStaff(() => allRequests())
  }),

  route(endpoints.approveRequest, async ({ id }) => {
    await latency()

    return approveRequest(id)
  }),

  routeWithBody(endpoints.rejectRequest, async ({ reason }, { id }) => {
    await latency()

    return rejectRequest(id, reason)
  }),

  route(endpoints.complianceReviewers, async () => {
    await latency()

    return withStaff(() => reviewers())
  }),

  route(endpoints.claimApplication, async ({ id }) => {
    await latency()

    return withCase(id, claim)
  }),

  routeWithBody(endpoints.assignApplication, async ({ reviewerId }, { id }) => {
    await latency()

    return withCase(id, (lead, application) => assign(lead, application, reviewerId))
  }),
]
