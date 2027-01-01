import { STAFF_TITLE, APPLICATION_STATUS, type Application, type QueueItem, type StaffTitle } from '@/contract'
import { isOpen } from '../onboarding/applications'

/** Only a lead hands work to others (spec: compliance console, roles). */
export const isLead = (title: StaffTitle | undefined) => title === STAFF_TITLE.compliance_lead

/** Waiting for a reviewer to claim it. */
export const isUnclaimed = (item: Application | QueueItem) =>
  item.status === APPLICATION_STATUS.submitted && !item.reviewer

/** In review with `reviewer` from `at`; 'decided' once it has a decision, 'taken' once someone else has it. */
export function claimed<A extends Application>(application: A, reviewer: string, at: string): A | 'decided' | 'taken' {
  if (!isOpen(application)) return 'decided'
  if (!isUnclaimed(application)) return 'taken'

  return { ...application, status: APPLICATION_STATUS.in_review, reviewer, reviewStartedAt: at }
}

/**
 * With `reviewer` now. An unclaimed case goes into review from `at`; one in review, or waiting on the client, keeps
 * its status. 'decided' once it has a decision.
 */
export function assigned<A extends Application>(application: A, reviewer: string, at: string): A | 'decided' {
  if (!isOpen(application)) return 'decided'

  const assignedOne = { ...application, reviewer }
  if (application.status !== APPLICATION_STATUS.submitted) return assignedOne

  return { ...assignedOne, status: APPLICATION_STATUS.in_review, reviewStartedAt: at }
}
