import type { QueuedRequest, SubAccountRequest, VirtualIbanRequest } from '@/contract'
import type { ActivityLine } from '../onboarding/activity'

/** What an entity asks compliance for: a virtual IBAN or a sub-account. */
type ComplianceRequest = VirtualIbanRequest | SubAccountRequest

/** Who made a request, for which entity and when, as the server records it. */
type Made = Pick<ComplianceRequest, 'id' | 'entityId' | 'requestedBy' | 'requestedAt'>

/** A request starts with compliance, Pending, until they approve or reject it (spec: lifecycles). */
export const newRequest = <Asked>(asked: Asked, made: Made) => ({ ...asked, ...made, status: 'Pending' as const })

/** Still with compliance: neither approved nor rejected. */
export const inReview = (request: Pick<ComplianceRequest, 'status'>) => request.status === 'Pending'

/** Still listed as a request where it was asked for: in review or rejected. An approved one is the account it opened. */
export const isUnopened = (request: Pick<ComplianceRequest, 'status'>) => request.status !== 'Active'

/** What compliance decides, once and for good; a rejection says why, in words the client sees. */
export type Decision = { status: 'Active' } | { status: 'Rejected'; rejectionReason: string }

const IN_SENTENCE: Record<QueuedRequest['kind'], string> = {
  'Sub-account': 'sub-account',
  'Virtual IBAN': 'virtual IBAN',
}

/** What the decision adds to the client's Recent activity. */
export const decisionLine = ({ kind, name }: QueuedRequest, { status }: Decision): ActivityLine =>
  status === 'Active'
    ? { message: `${kind} ${name} is now active`, tone: 'done' }
    : { message: `Compliance rejected the ${IN_SENTENCE[kind]} ${name}`, tone: 'danger' }
