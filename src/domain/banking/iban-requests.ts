import type { RequestVirtualIban, VirtualIbanRequest } from '@/contract'

/** Who made a request, where and when, as the server records it. */
type Made = { id: string; entityId: string; requestedBy: string; requestedAt: string }

/** A request starts with compliance, Pending, until they approve or reject it (spec: lifecycles). */
export const newIbanRequest = (asked: RequestVirtualIban, made: Made): VirtualIbanRequest => ({
  ...asked,
  ...made,
  status: 'Pending',
})

/** Still with compliance: neither approved nor rejected. */
export const inReview = (request: VirtualIbanRequest) => request.status === 'Pending'
