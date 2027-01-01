import { allRequests, storeRequestDecision } from '@/server/store/requests'

/** Rejects a sub-account or virtual IBAN request as compliance would, without signing in as them. */
export function rejectRequest(id: string, rejectionReason: string) {
  const request = allRequests().find((candidate) => candidate.id === id)
  if (!request) throw new Error(`No request ${id}`)

  storeRequestDecision(request, { status: 'rejected', rejectionReason }, new Date().toISOString())
}
