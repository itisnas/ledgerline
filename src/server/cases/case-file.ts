import type { CaseFile, Me, QueueItem } from '@/contract'
import { isSubmitted, queueItem } from '@/domain/compliance/queue'
import type { Refusal } from '@/domain/compliance/review'
import { changesSinceReview } from '@/domain/compliance/review-record'
import { riskAssessment } from '@/domain/compliance/risk'
import { screened } from '@/domain/compliance/screening'
import { withStaff } from '../guards'
import { problem } from '../responses'
import { registeredCompany } from '../seeds/companies-house'
import { allApplications, published, storeApplication } from '../store/applications'
import { auditOf } from '../store/audit'
import type { StoredApplication } from '../store/db'
import { reviewOf, storeScreening } from '../store/reviews'

/** Runs `then` for compliance staff with a submitted application; otherwise answers why not. */
export function withCase(
  id: string,
  then: (reviewer: Me, application: StoredApplication) => Response | QueueItem | CaseFile,
) {
  return withStaff((reviewer) => {
    const application = allApplications().find((candidate) => candidate.id === id)
    if (!application || !isSubmitted(application)) return problem(404, 'No such application')

    return then(reviewer, application)
  })
}

/** The case as the queue lists it, and as the rules on who may work on it read it. */
export function itemOf(application: StoredApplication) {
  const shown = published(application)
  if (!isSubmitted(shown)) throw new Error(`${application.id} is a case but was never submitted`)

  return queueItem(shown, reviewOf(application.id))
}

/**
 * Stores the case as changed, on both sides, and answers with it as the queue lists it. A case going into review for
 * the first time is screened then.
 */
export function storeCase(changed: StoredApplication) {
  const stored = storeApplication(changed.id, () => changed)

  if (!reviewOf(changed.id).screening) storeScreening(changed.id, screened(stored, new Date().toISOString()))

  return itemOf(changed)
}

/** Staff see the application without its owner's account, and its company as the register has it. */
export function caseFile(application: StoredApplication): CaseFile {
  const shown = published(application)
  const review = reviewOf(application.id)

  return {
    item: itemOf(application),
    application: shown,
    checks: review.checks,
    register: registeredCompany(application.companyDetails.companyNumber),
    screening: review.screening,
    risk: riskAssessment(shown, review.screening, review.riskOverride),
    changes: changesSinceReview(shown, review),
    previous: review.previous,
    approvals: review.approvals ?? [],
    notes: review.notes ?? [],
    audit: auditOf(application.id),
  }
}

export const CHECKS_REFUSED: Record<Refusal, { status: number; title: string }> = {
  'not yours': { status: 403, title: 'Claim this case to verify and flag it' },
  decided: { status: 409, title: 'This case is decided' },
}
