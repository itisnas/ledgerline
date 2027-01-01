import type { CheckVerdict, HitVerdict, RejectionCategory, RiskRating, ScreeningList } from '@/contract'

// A case's values in words. They are here, not in the app, because the audit log's sentences say them too.

export const CHECK_VERDICT_LABEL: Record<CheckVerdict, string> = {
  verified: 'Verified',
  flagged: 'Flagged',
}

export const HIT_VERDICT_LABEL: Record<HitVerdict, string> = {
  false_positive: 'False positive',
  true_match: 'True match',
}

export const REJECTION_CATEGORY_LABEL: Record<RejectionCategory, string> = {
  identity_unverified: 'Unable to verify identity',
  source_of_funds: 'Source of funds',
  high_risk_jurisdiction: 'High-risk jurisdiction',
  prohibited_business: 'Prohibited business',
  other: 'Other',
}

export const RISK_RATING_LABEL: Record<RiskRating, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

export const SCREENING_LIST_LABEL: Record<ScreeningList, string> = {
  sanctions: 'Sanctions',
  adverse_media: 'Adverse media',
  pep: 'PEP',
}
