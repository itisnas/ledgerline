import type { QueueStatus } from '@/contract'
import type { Status } from '@/web/lib/status'
import { plural } from '@/web/lib/format'

/** How the console names each status: a case waiting on its client says so. */
export const STATUS_LABEL: Record<QueueStatus, Status> = {
  Submitted: 'Submitted',
  'In review': 'In review',
  'More information needed': 'Waiting on client',
  Approved: 'Approved',
  Rejected: 'Rejected',
}

export const ageText = (days: number) => plural(days, 'day')
