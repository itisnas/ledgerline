import type { QueueStatus } from '@/contract'
import { STATUS_LABEL, type Status } from '@/web/lib/status'
import { plural } from '@/web/lib/format'

/** How the console names each status: a case waiting on its client says so. */
export const QUEUE_STATUS_LABEL: Record<QueueStatus, Status> = {
  ...STATUS_LABEL,
  more_information_needed: 'Waiting on client',
}

export const ageText = (days: number) => plural(days, 'day')
