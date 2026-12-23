import { SectionName, type Application, type FieldCheck, type Screening } from '@/contract'
import { sectionReview } from './review'
import { blocksApproval, openHits } from './screening'

/** What still stands between a case and approval (spec: compliance rules). */
export type ApprovalGaps = { sections: number; hits: number; sanctionsMatch: boolean }

/**
 * An application can be approved only when every section is verified and every screening hit is resolved, with no
 * true sanctions match.
 */
export function approvalGaps(
  application: Application,
  checks: FieldCheck[],
  screening: Screening | undefined,
): ApprovalGaps {
  return {
    sections: SectionName.options.filter((section) => sectionReview(application, section, checks) !== 'Verified')
      .length,
    hits: openHits(screening).length,
    sanctionsMatch: blocksApproval(screening),
  }
}
