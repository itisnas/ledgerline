import { PROBLEM_CODE, REQUEST_STATUS } from '@/contract'
import { inReview, type Decision } from '@/domain/banking/requests'
import { requestDecidedEvent } from '@/domain/compliance/audit'
import { withStaff } from '../guards'
import { problem } from '../responses'
import { recordAudit } from '../store/audit'
import { allRequests, storeRequestDecision } from '../store/requests'

/** Any of the compliance team may decide a request, once: unlike a case, nobody claims it first. */
const decide = (id: string, decision: Decision) =>
  withStaff((reviewer) => {
    const request = allRequests().find((candidate) => candidate.id === id)
    if (!request) return problem(PROBLEM_CODE.request_not_found)
    if (!inReview(request)) return problem(PROBLEM_CODE.request_decided)

    const at = new Date().toISOString()
    const decided = storeRequestDecision(request, decision, at)
    recordAudit({ application: { id: undefined, entityName: request.entityName }, by: reviewer, at }, [
      requestDecidedEvent(request, decision),
    ])

    return decided
  })

export const approveRequest = (id: string) => decide(id, { status: REQUEST_STATUS.active })

export const rejectRequest = (id: string, rejectionReason: string) =>
  decide(id, { status: REQUEST_STATUS.rejected, rejectionReason })
