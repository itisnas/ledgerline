import type { Application, FieldCheck, QueueItem, QueueStatus, RiskOverride, RiskRating, Screening } from '@/contract'
import { isOpen } from '../onboarding/applications'
import { ratingOf, riskAssessment } from './risk'
import { DAY_MS, workingDaysSince } from './working-days'

/** What compliance holds about an application apart from the application itself. */
export type ReviewRecord = {
  resubmittedAt?: string
  changedFields: string[]
  checks: FieldCheck[]
  /** Absent until the case is first claimed. */
  screening?: Screening
  riskOverride?: RiskOverride
  /** A decided case keeps the rating it was decided at, whatever the factors say later. */
  decidedRisk?: RiskRating
}

/** Compliance's record of a case it has just received. */
export const newReview = (): ReviewRecord => ({ changedFields: [], checks: [] })

/** A submitted application: one compliance can see. */
export type SubmittedApplication = Application & { status: QueueStatus; submittedAt: string }

export function isSubmitted(application: Application): application is SubmittedApplication {
  return application.status !== 'Draft' && application.submittedAt !== undefined
}

/** The rating a case goes by: the automatic one or a lead's, until a decision fixes it. */
function riskOf(application: Application, review: ReviewRecord) {
  if (!isOpen(application) && review.decidedRisk) return review.decidedRisk

  return ratingOf(riskAssessment(application, review.screening, review.riskOverride))
}

/** The application as the queue lists it, with compliance's own record of it. */
export function queueItem(application: SubmittedApplication, review: ReviewRecord): QueueItem {
  return {
    id: application.id,
    reference: application.reference,
    entityName: application.entityName,
    kind: application.kind,
    country: application.companyDetails.country,
    risk: riskOf(application, review),
    status: application.status,
    submittedAt: application.submittedAt,
    reviewer: application.reviewer,
    infoRequestedAt: application.infoRequestedAt,
    openRequests: application.requests.length,
    decidedAt: application.decidedAt,
    resubmittedAt: review.resubmittedAt,
    changedFields: review.changedFields.length,
  }
}

/** Oldest submission first, as the queue starts. */
export const bySubmission = (a: QueueItem, b: QueueItem) => a.submittedAt.localeCompare(b.submittedAt)

/** Working days the case has waited since submission, up to its decision once it has one. */
export function timeInQueue(item: QueueItem, now = new Date()) {
  return workingDaysSince(item.submittedAt, item.decidedAt ? new Date(item.decidedAt) : now)
}

/** The SLA: a case should be decided within 3 working days of submission. */
export const SLA_DAYS = 3

export type AgeTone = 'quiet' | 'warning' | 'danger'

/** How time in queue reads: amber after 2 days, red once over the SLA. */
export function ageTone(days: number): AgeTone {
  if (days > SLA_DAYS) return 'danger'
  if (days > SLA_DAYS - 1) return 'warning'

  return 'quiet'
}

export type QueueTab = 'unassigned' | 'mine' | 'review' | 'client' | 'decided'

/** The Decided tab looks back this far. */
const DECIDED_DAYS = 30

/** Whether the moment fell in the last `days` days. */
export const withinDays = (iso: string, days: number, now = new Date()) =>
  Date.parse(iso) >= now.getTime() - days * DAY_MS

const decidedWithin = (item: QueueItem, days: number, now: Date) =>
  item.decidedAt !== undefined && withinDays(item.decidedAt, days, now)

const isUnassigned = (item: QueueItem) => item.status === 'Submitted' && item.reviewer === undefined

const isInReview = (item: QueueItem) => item.status === 'In review'

const isWaitingOnClient = (item: QueueItem) => item.status === 'More information needed'

/** Whether the case belongs on the tab, for `reviewer`. */
export function inTab(tab: QueueTab, item: QueueItem, reviewer: string, now = new Date()) {
  const belongs: Record<QueueTab, () => boolean> = {
    unassigned: () => isUnassigned(item),
    mine: () => isInReview(item) && item.reviewer === reviewer,
    review: () => isInReview(item),
    client: () => isWaitingOnClient(item),
    decided: () => decidedWithin(item, DECIDED_DAYS, now),
  }

  return belongs[tab]()
}

/**
 * The open cases `reviewer` holds, the overview's "My reviews": those waiting on them first, then those waiting on the
 * client.
 */
export function reviewsOf(items: QueueItem[], reviewer: string) {
  const theirs = items.filter((item) => item.reviewer === reviewer)

  return [...theirs.filter(isInReview), ...theirs.filter(isWaitingOnClient)]
}

/** Cases the client changed when they resubmitted, newest first. */
export function resubmitted(items: QueueItem[]) {
  return items
    .filter((item) => item.resubmittedAt !== undefined && item.decidedAt === undefined)
    .sort((a, b) => (b.resubmittedAt ?? '').localeCompare(a.resubmittedAt ?? ''))
}

export type ReviewerCount = { reviewer: string; count: number }

export type OverviewStats = {
  unassigned: { count: number; oldestDays: number }
  inReview: { count: number; yours: number; others: ReviewerCount[] }
  waitingOnClient: { count: number; oldest?: QueueItem }
  slaBreaches: number
  decidedThisWeek: { approved: number; rejected: number }
}

/** How many cases each reviewer other than `reviewer` holds. */
function othersCounts(items: QueueItem[], reviewer: string): ReviewerCount[] {
  const counts = new Map<string, number>()
  for (const item of items) {
    if (item.reviewer && item.reviewer !== reviewer) counts.set(item.reviewer, (counts.get(item.reviewer) ?? 0) + 1)
  }

  return [...counts].map(([name, count]) => ({ reviewer: name, count }))
}

/** The overview's stat cards, for `reviewer`. "This week" is the last seven days. */
export function overviewStats(items: QueueItem[], reviewer: string, now = new Date()): OverviewStats {
  const unassigned = items.filter(isUnassigned)
  const inReview = items.filter(isInReview)
  const waiting = items.filter(isWaitingOnClient).sort(bySubmission)
  const decided = items.filter((item) => decidedWithin(item, 7, now))

  return {
    unassigned: {
      count: unassigned.length,
      oldestDays: Math.max(0, ...unassigned.map((item) => timeInQueue(item, now))),
    },
    inReview: {
      count: inReview.length,
      yours: inReview.filter((item) => item.reviewer === reviewer).length,
      others: othersCounts(inReview, reviewer),
    },
    waitingOnClient: { count: waiting.length, oldest: waiting[0] },
    slaBreaches: inReview.filter((item) => ageTone(timeInQueue(item, now)) === 'danger').length,
    decidedThisWeek: {
      approved: decided.filter((item) => item.status === 'Approved').length,
      rejected: decided.filter((item) => item.status === 'Rejected').length,
    },
  }
}
