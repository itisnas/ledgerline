import type { ActivityEvent, Application, ApplicationStatus } from '@/contract'
import { plural } from '../names'
import { isSentBack } from './applications'

/** One line of Recent activity, before the store dates it. The client reads it, so nothing only compliance knows. */
export type ActivityLine = Pick<ActivityEvent, 'message' | 'tone'>

const nothing = () => undefined

/**
 * What an application reaching each status reads as. A reviewer taking the case, In review, says nothing. Every status
 * is listed, so a new one needs a decision here.
 */
const LINES: Record<ApplicationStatus, (application: Application) => ActivityLine | undefined> = {
  Draft: nothing,
  Submitted: ({ entityName }) => ({ message: `${entityName} was submitted to compliance`, tone: 'info' }),
  'In review': nothing,
  'More information needed': ({ entityName, requests }) => ({
    message: `Compliance asked ${entityName} for ${plural(requests.length, 'more item')}`,
    tone: 'warning',
  }),
  Approved: ({ entityName }) => ({ message: `Compliance approved ${entityName}`, tone: 'done' }),
  Rejected: ({ entityName }) => ({ message: `Compliance rejected ${entityName}`, tone: 'danger' }),
}

/** What a change to an application adds to its client's activity; most changes add nothing. */
export function activityLine(before: Application, after: Application): ActivityLine | undefined {
  if (before.status === after.status) return undefined

  // Only resubmitting takes an application the client was asked about out of that status.
  if (isSentBack(before)) return { message: `${after.entityName} was resubmitted to compliance`, tone: 'info' }

  return LINES[after.status](after)
}

/** Its accounts have opened. */
export const wentLive = (entityName: string): ActivityLine => ({ message: `${entityName} is live`, tone: 'done' })
