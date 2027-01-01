import {
  REQUEST_STATUS,
  type RequestKind,
  type QueuedRequest,
  type SubAccountRequest,
  type VirtualIbanRequest,
} from '@/contract'
import type { ActivityLine } from '../onboarding/activity'

/** What an entity asks compliance for: a virtual IBAN or a sub-account. */
type ComplianceRequest = VirtualIbanRequest | SubAccountRequest

/** Who made a request, for which entity and when, as the server records it. */
type Made = Pick<ComplianceRequest, 'id' | 'entityId' | 'requestedBy' | 'requestedAt'>

/** A request starts with compliance, pending, until they approve or reject it (spec: lifecycles). */
export const newRequest = <Asked>(asked: Asked, made: Made) => ({ ...asked, ...made, status: REQUEST_STATUS.pending })

/** Still with compliance: neither approved nor rejected. */
export const inReview = (request: Pick<ComplianceRequest, 'status'>) => request.status === REQUEST_STATUS.pending

/** Still listed as a request where it was asked for: in review or rejected. An approved one is the account it opened. */
export const isUnopened = (request: Pick<ComplianceRequest, 'status'>) => request.status !== REQUEST_STATUS.active

/** What compliance decides, once and for good; a rejection says why, in words the client sees. */
export type Decision = { status: 'active' } | { status: 'rejected'; rejectionReason: string }

/** Each kind in words, as a sentence starts with it. */
export const REQUEST_KIND_LABEL: Record<RequestKind, string> = {
  sub_account: 'Sub-account',
  virtual_iban: 'Virtual IBAN',
}

const IN_SENTENCE: Record<RequestKind, string> = {
  sub_account: 'sub-account',
  virtual_iban: 'virtual IBAN',
}

/** What the decision adds to the client's Recent activity. */
export const decisionLine = ({ kind, name }: QueuedRequest, { status }: Decision): ActivityLine =>
  status === REQUEST_STATUS.active
    ? { message: `${REQUEST_KIND_LABEL[kind]} ${name} is now active`, tone: 'done' }
    : { message: `Compliance rejected the ${IN_SENTENCE[kind]} ${name}`, tone: 'danger' }
