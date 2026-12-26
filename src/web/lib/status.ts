import type { RiskRating } from '@/contract'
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

export const TONES: Tone[] = ['success', 'info', 'warning', 'danger', 'neutral']

const isStatus = (name: string): name is Status => name in STATUS_TONE

/** Every status shown in one tone, in the order listed above. */
export function statusesWithTone(tone: Tone): Status[] {
  return Object.keys(STATUS_TONE)
    .filter(isStatus)
    .filter((status) => STATUS_TONE[status] === tone)
}

/** A risk rating's tone, wherever it shows: its meter and its badge. */
export const RISK_TONE: Record<RiskRating, Tone> = { Low: 'success', Medium: 'warning', High: 'danger' }
