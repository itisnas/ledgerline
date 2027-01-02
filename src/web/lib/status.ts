import type {
  EntityStatus,
  IdCheckStatus,
  PaymentStatus,
  RegisterStatus,
  RequestStatus,
  RiskRating,
  SectionStatus,
  TradeStatus,
} from '@/contract'

// Every status uses exactly one colour, everywhere it appears (spec, "Status colours").
export type Tone = 'success' | 'info' | 'warning' | 'danger' | 'neutral'

export const STATUS_TONE = {
  Active: 'success',
  Approved: 'success',
  Sent: 'success',
  Completed: 'success',
  Settled: 'success',
  Paid: 'success',
  Verified: 'success',
  Complete: 'success',
  Match: 'success',
  Healthy: 'success',
  'Low risk': 'success',
  Submitted: 'info',
  'In review': 'info',
  Pending: 'info',
  Processing: 'info',
  'Link sent': 'info',
  'In progress': 'info',
  Invited: 'info',
  Preview: 'info',
  'Awaiting approval': 'warning',
  Scheduled: 'warning',
  'More information needed': 'warning',
  'Action required': 'warning',
  'Needs information': 'warning',
  'Close match': 'warning',
  Unpaid: 'warning',
  'Waiting on client': 'warning',
  Degraded: 'warning',
  'Medium risk': 'warning',
  Failed: 'danger',
  Rejected: 'danger',
  Overdue: 'danger',
  'No match': 'danger',
  Suspended: 'danger',
  Down: 'danger',
  'Partial outage': 'danger',
  'High risk': 'danger',
  'True match': 'danger',
  Draft: 'neutral',
  'Not started': 'neutral',
  'Not sent': 'neutral',
  'Not reviewed': 'neutral',
  Unassigned: 'neutral',
  Inactive: 'neutral',
  Cancelled: 'neutral',
  Expired: 'neutral',
  'False positive': 'neutral',
  Sample: 'neutral',
} as const satisfies Record<string, Tone>

export type Status = keyof typeof STATUS_TONE

/** Every status the API gives a badge; an application's are among its entity's. */
type StatusCode = EntityStatus | SectionStatus | IdCheckStatus | PaymentStatus | TradeStatus | RequestStatus

/** The words for each status. One list for them all: a code several things share reads the same on each. */
export const STATUS_LABEL: Record<StatusCode, Status> = {
  active: 'Active',
  inactive: 'Inactive',
  draft: 'Draft',
  submitted: 'Submitted',
  in_review: 'In review',
  more_information_needed: 'More information needed',
  approved: 'Approved',
  rejected: 'Rejected',
  not_started: 'Not started',
  in_progress: 'In progress',
  complete: 'Complete',
  action_required: 'Action required',
  not_sent: 'Not sent',
  link_sent: 'Link sent',
  verified: 'Verified',
  failed: 'Failed',
  awaiting_approval: 'Awaiting approval',
  scheduled: 'Scheduled',
  processing: 'Processing',
  sent: 'Sent',
  completed: 'Completed',
  cancelled: 'Cancelled',
  pending: 'Pending',
  settled: 'Settled',
}

export const REGISTER_STATUS_LABEL: Record<RegisterStatus, string> = { active: 'Active', dissolved: 'Dissolved' }

/** A tone as a tint and its text colour, for a badge or a marker. */
export const TONE_CLASS: Record<Tone, string> = {
  success: 'bg-success-bg text-success',
  info: 'bg-info-bg text-info',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  neutral: 'bg-neutral-bg text-neutral',
}

export const TONES: Tone[] = ['success', 'info', 'warning', 'danger', 'neutral']

const isStatus = (name: string): name is Status => name in STATUS_TONE

/** Every status shown in one tone, in the order listed above. */
export function statusesWithTone(tone: Tone): Status[] {
  return Object.keys(STATUS_TONE)
    .filter(isStatus)
    .filter((status) => STATUS_TONE[status] === tone)
}

/** A risk rating's tone, wherever it shows: its meter and its badge. */
export const RISK_TONE: Record<RiskRating, Tone> = { low: 'success', medium: 'warning', high: 'danger' }
