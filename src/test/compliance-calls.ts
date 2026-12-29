import {
  endpoints,
  type FieldCheck,
  type OverrideRiskRequest,
  type RejectRequest,
  type ResolveHitRequest,
  type SendInfoRequest,
} from '@/contract'
import { read } from '@/server/store/db'
import { ApiError, apiClient } from '@/web/api/client'

export const getQueue = () => apiClient.get(endpoints.complianceQueue)

export const claim = (id: string) => apiClient.send(endpoints.claimApplication, undefined, { params: { id } })

export const approve = (id: string, note = 'Everything checks out.') =>
  apiClient.send(endpoints.approveApplication, { note }, { params: { id } })

export const assign = (id: string, reviewerId: string) =>
  apiClient.send(endpoints.assignApplication, { reviewerId }, { params: { id } })

/** The status an API call answers with when it fails, or undefined if it succeeds. */
export const failure = (call: Promise<unknown>) =>
  call.then(
    () => undefined,
    (error: ApiError) => error.status,
  )

/** The application's entity, as its client's dashboard shows it. */
export const entityOf = (id: string) => read().entities.find((entity) => entity.id === id)

export const getCase = (id: string) => apiClient.get(endpoints.complianceCase, undefined, { id })

export const check = (id: string, checks: FieldCheck[]) =>
  apiClient.send(endpoints.checkFields, { checks }, { params: { id } })

export const resolveHit = (id: string, body: ResolveHitRequest) =>
  apiClient.send(endpoints.resolveHit, body, { params: { id } })

export const overrideRisk = (id: string, body: OverrideRiskRequest) =>
  apiClient.send(endpoints.overrideRisk, body, { params: { id } })

export const FALSE_POSITIVE: ResolveHitRequest = {
  verdict: 'False positive',
  note: 'Different date of birth (1961) and nationality. Not our applicant.',
}

export const requestInfo = (id: string, body: SendInfoRequest) =>
  apiClient.send(endpoints.requestInfo, body, { params: { id } })

export const reject = (id: string, body: RejectRequest) =>
  apiClient.send(endpoints.rejectApplication, body, { params: { id } })
