import { z } from 'zod'
import {
  Application,
  Approval,
  Assignment,
  FieldCheck,
  IsoDateTime,
  Note,
  RiskOverride,
  RiskRating,
  Screening,
  type FieldRef,
  type QueueItem,
  type QueueStatus,
} from '@/contract'
import { isOpen } from '../onboarding/applications'
import { changedFields, withoutChecksOn } from './changes'
import { ratingOf, riskAssessment } from './risk'
import { DAY_MS, lastWorkingMorning, ukDay, workingDaysSince } from './working-days'

/** What compliance holds about an application apart from the application itself. */
export const ReviewRecord = z.object({
  /** The application as its reviewer last saw it, when they sent it back to the client. */
  previous: Application.optional(),
  /** When the client sent it back to compliance, until the reviewer sends it to them again. */
  resubmittedAt: IsoDateTime.optional(),
  /** Absent for a case its reviewer claimed. */
  assignment: Assignment.optional(),
  checks: z.array(FieldCheck),
  /** Absent until the case is first claimed. */
  screening: Screening.optional(),
  riskOverride: RiskOverride.optional(),
  /** Absent until someone approves; a High risk case holds one while it waits for the second. */
  approvals: z.array(Approval).optional(),
  /** A decided case keeps the rating it was decided at, whatever the factors say later. */
  decidedRisk: RiskRating.optional(),
  /** Internal, oldest first; absent until someone writes one. */
  notes: z.array(Note).optional(),
})
export type ReviewRecord = z.infer<typeof ReviewRecord>

/** Compliance's record of a case it has just received. */
export const newReview = (): ReviewRecord => ({ checks: [] })

/** The fields the client changed when they last resubmitted, measured against what the reviewer last saw. */
export function changesSinceReview(application: Application, review: ReviewRecord): FieldRef[] {
  if (!review.resubmittedAt || !review.previous) return []

  return changedFields(review.previous, application)
}

/** The review once the client resubmits at `at`: the fields they changed lose their checks, to be reviewed again. */
export function withResubmission(review: ReviewRecord, application: Application, at: string): ReviewRecord {
  const resubmittedReview = { ...review, resubmittedAt: at }

  return {
    ...resubmittedReview,
    checks: withoutChecksOn(review.checks, changesSinceReview(application, resubmittedReview)),
  }
}

/** A submitted application: one compliance can see. */
export type SubmittedApplication = Application & { status: QueueStatus; submittedAt: string }

export function isSubmitted(application: Application): application is SubmittedApplication {
  return application.status !== 'Draft' && application.submittedAt !== undefined
}

/** The rating a case goes by: the automatic one or a lead's, until a decision fixes it. */
export function riskOf(application: Application, review: ReviewRecord) {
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
    assignment: review.assignment,
    changedFields: changesSinceReview(application, review).length,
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

/** Waiting for a reviewer to claim it: the queue's Unassigned tab and the console's Applications badge. */
export const isUnassigned = (item: QueueItem) => item.status === 'Submitted' && item.reviewer === undefined

const isInReview = (item: QueueItem) => item.status === 'In review'

const isOverSla = (item: QueueItem, now: Date) => isInReview(item) && timeInQueue(item, now) > SLA_DAYS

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

/** The console checks the SLA each working morning, so an overdue case is news again each day from then. */
export const SLA_CHECK_TIME = '08:00'

/** `day` is the UK date it is still over on, e.g. "2026-12-15", checked at SLA_CHECK_TIME. */
type OverdueNotice = { kind: 'over SLA'; item: QueueItem; days: number; day: string }
type HandedNotice = { kind: 'assigned'; item: QueueItem } & Assignment
export type AssignmentNotice = OverdueNotice | HandedNotice

/** Given to `reviewer` by someone else, as the bell tells it; none for a case they claimed or gave themselves. */
function handedTo(item: QueueItem, reviewer: string): HandedNotice[] {
  const { assignment } = item
  if (!assignment || assignment.by === reviewer) return []

  return [{ kind: 'assigned', item, ...assignment }]
}

/**
 * The bell's "Assigned to you": the reviewer's cases over the SLA, then those someone else gave them, newest first
 * (canvas CmpBell).
 */
export function yourAssignments(items: QueueItem[], reviewer: string, now = new Date()): AssignmentNotice[] {
  const theirs = reviewsOf(items, reviewer)

  const checked = lastWorkingMorning(now, SLA_CHECK_TIME)
  const overdue = theirs
    .filter((item) => isOverSla(item, checked))
    .map((item): OverdueNotice => ({ kind: 'over SLA', item, days: timeInQueue(item, checked), day: ukDay(checked) }))

  const handed = theirs
    .filter((item) => !isOverSla(item, checked))
    .flatMap((item) => handedTo(item, reviewer))
    .sort((a, b) => b.at.localeCompare(a.at))

  return [...overdue, ...handed]
}

/** Cases the client changed when they resubmitted, newest first. */
export function resubmitted(items: QueueItem[]) {
  return items
    .filter((item) => item.resubmittedAt !== undefined && item.decidedAt === undefined)
    .sort((a, b) => (b.resubmittedAt ?? '').localeCompare(a.resubmittedAt ?? ''))
}

type ReviewerCount = { reviewer: string; count: number }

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
    slaBreaches: inReview.filter((item) => isOverSla(item, now)).length,
    decidedThisWeek: {
      approved: decided.filter((item) => item.status === 'Approved').length,
      rejected: decided.filter((item) => item.status === 'Rejected').length,
    },
  }
}
