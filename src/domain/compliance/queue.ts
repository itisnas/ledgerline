import { APPLICATION_STATUS, Application, type QueueItem, type QueueStatus } from '@/contract'
import { isOpen } from '../onboarding/applications'
import { changesSinceReview, ReviewRecord } from './review-record'
import { ratingOf, riskAssessment } from './risk'
import { DAY_MS, workingDaysSince } from './working-days'

/** A submitted application: one compliance can see. */
export type SubmittedApplication = Application & { status: QueueStatus; submittedAt: string }

export function isSubmitted(application: Application): application is SubmittedApplication {
  return application.status !== APPLICATION_STATUS.draft && application.submittedAt !== undefined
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
    reviewer: review.reviewer,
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

export const decidedWithin = (item: QueueItem, days: number, now: Date) =>
  item.decidedAt !== undefined && withinDays(item.decidedAt, days, now)

/** Waiting for a reviewer to claim it: the queue's Unassigned tab and the console's Applications badge. */
export const isUnassigned = (item: QueueItem) =>
  item.status === APPLICATION_STATUS.submitted && item.reviewer === undefined

export const isInReview = (item: QueueItem) => item.status === APPLICATION_STATUS.in_review

export const isOverSla = (item: QueueItem, now: Date) => isInReview(item) && timeInQueue(item, now) > SLA_DAYS

export const isWaitingOnClient = (item: QueueItem) => item.status === APPLICATION_STATUS.more_information_needed

/** Whether the case belongs on the tab, for the reviewer. */
export function inTab(tab: QueueTab, item: QueueItem, reviewerId: string, now = new Date()) {
  const belongs: Record<QueueTab, () => boolean> = {
    unassigned: () => isUnassigned(item),
    mine: () => isInReview(item) && item.reviewer?.id === reviewerId,
    review: () => isInReview(item),
    client: () => isWaitingOnClient(item),
    decided: () => decidedWithin(item, DECIDED_DAYS, now),
  }

  return belongs[tab]()
}

/**
 * The open cases a reviewer holds, the overview's "My reviews": those waiting on them first, then those waiting on the
 * client.
 */
export function reviewsOf(items: QueueItem[], reviewerId: string) {
  const theirs = items.filter((item) => item.reviewer?.id === reviewerId)

  return [...theirs.filter(isInReview), ...theirs.filter(isWaitingOnClient)]
}

/** Cases the client changed when they resubmitted, newest first. */
export function resubmitted(items: QueueItem[]) {
  return items
    .filter((item) => item.resubmittedAt !== undefined && item.decidedAt === undefined)
    .sort((a, b) => (b.resubmittedAt ?? '').localeCompare(a.resubmittedAt ?? ''))
}
