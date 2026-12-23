import type { FieldCheck } from '@/contract'
import { newReview } from '@/domain/compliance/queue'
import { read, write } from './db'

/**
 * Compliance's record of an application. Every submitted application has one, so a missing one is a bug, and it throws.
 */
export function reviewOf(applicationId: string) {
  const review = read().reviews.find((candidate) => candidate.applicationId === applicationId)
  if (!review) throw new Error(`No review for ${applicationId}`)

  return review
}

/** Opens compliance's record when a client submits. */
export function openReview(applicationId: string) {
  write((db) => {
    db.reviews.push({ applicationId, ...newReview() })
  })
}

/** The reviewer's checks on an application's fields, as they now stand. */
export function storeChecks(applicationId: string, checks: FieldCheck[]) {
  write((db) => {
    const review = db.reviews.find((candidate) => candidate.applicationId === applicationId)
    if (!review) throw new Error(`No review for ${applicationId}`)

    review.checks = checks
  })
}
