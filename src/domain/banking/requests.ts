import type { SubAccountRequest, VirtualIbanRequest } from '@/contract'

/** What an entity asks compliance for: a virtual IBAN or a sub-account. */
type ComplianceRequest = VirtualIbanRequest | SubAccountRequest

/** Who made a request, for which entity and when, as the server records it. */
type Made = Pick<ComplianceRequest, 'id' | 'entityId' | 'requestedBy' | 'requestedAt'>

/** A request starts with compliance, Pending, until they approve or reject it (spec: lifecycles). */
export const newRequest = <Asked>(asked: Asked, made: Made) => ({ ...asked, ...made, status: 'Pending' as const })

/** Still with compliance: neither approved nor rejected. */
export const inReview = (request: Pick<ComplianceRequest, 'status'>) => request.status === 'Pending'
