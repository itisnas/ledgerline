import { RISK_RATING, APPLICATION_STATUS, type RiskRating } from '@/contract'

/** An application from another client that compliance has decided. */
export type DecidedElsewhere = {
  id: string
  reference: string
  entityName: string
  companyNumber: string
  town: string
  status: 'approved' | 'rejected'
  decidedAt: string
  reviewer: 'Nadia Karim' | 'Owen Price'
  risk: RiskRating
}

/**
 * The console's decided applications from other clients (spec: 15 from the last 30 days, with Andrew's Nu Ventures).
 * The first four fall in the board's week: 3 approved, 1 rejected.
 */
// One row per line, so the seed reads as a table.
// prettier-ignore
export const DECIDED_ELSEWHERE: DecidedElsewhere[] = [
  { id: 'kestrel', reference: 'APP-2026-0429', entityName: 'Kestrel Couriers', companyNumber: '13105522', town: 'Bristol', status: APPLICATION_STATUS.approved, decidedAt: '2026-12-14T10:00:00Z', reviewer: 'Owen Price', risk: RISK_RATING.low },
  { id: 'brightwater', reference: 'APP-2026-0426', entityName: 'Brightwater Solar', companyNumber: '12730984', town: 'Cardiff', status: APPLICATION_STATUS.approved, decidedAt: '2026-12-11T15:30:00Z', reviewer: 'Nadia Karim', risk: RISK_RATING.medium },
  { id: 'tidewell', reference: 'APP-2026-0424', entityName: 'Tidewell Seafoods', companyNumber: '11846203', town: 'Grimsby', status: APPLICATION_STATUS.rejected, decidedAt: '2026-12-10T11:00:00Z', reviewer: 'Nadia Karim', risk: RISK_RATING.high },
  { id: 'oakline', reference: 'APP-2026-0420', entityName: 'Oakline Joinery', companyNumber: '10992617', town: 'Leeds', status: APPLICATION_STATUS.approved, decidedAt: '2026-12-09T09:45:00Z', reviewer: 'Owen Price', risk: RISK_RATING.low },
  { id: 'copperleaf', reference: 'APP-2026-0417', entityName: 'Copperleaf Studios', companyNumber: '13377904', town: 'Brighton', status: APPLICATION_STATUS.approved, decidedAt: '2026-12-07T14:00:00Z', reviewer: 'Owen Price', risk: RISK_RATING.low },
  { id: 'fernhill', reference: 'APP-2026-0414', entityName: 'Fernhill Dental', companyNumber: '09663120', town: 'Sheffield', status: APPLICATION_STATUS.approved, decidedAt: '2026-12-04T10:30:00Z', reviewer: 'Nadia Karim', risk: RISK_RATING.low },
  { id: 'marlow', reference: 'APP-2026-0412', entityName: 'Marlow Analytics', companyNumber: '12205846', town: 'Reading', status: APPLICATION_STATUS.approved, decidedAt: '2026-12-03T16:00:00Z', reviewer: 'Owen Price', risk: RISK_RATING.medium },
  { id: 'northgate', reference: 'APP-2026-0410', entityName: 'Northgate Pharmacy', companyNumber: '10478831', town: 'Newcastle', status: APPLICATION_STATUS.rejected, decidedAt: '2026-12-02T11:15:00Z', reviewer: 'Nadia Karim', risk: RISK_RATING.medium },
  { id: 'harbour', reference: 'APP-2026-0406', entityName: 'Harbour Coffee Roasters', companyNumber: '11520379', town: 'Plymouth', status: APPLICATION_STATUS.approved, decidedAt: '2026-11-30T09:30:00Z', reviewer: 'Owen Price', risk: RISK_RATING.low },
  { id: 'ashby', reference: 'APP-2026-0403', entityName: 'Ashby Rowe Consulting', companyNumber: '12966054', town: 'London', status: APPLICATION_STATUS.approved, decidedAt: '2026-11-26T13:00:00Z', reviewer: 'Nadia Karim', risk: RISK_RATING.low },
  { id: 'granite', reference: 'APP-2026-0399', entityName: 'Granite Peak Outdoor', companyNumber: '10853316', town: 'Kendal', status: APPLICATION_STATUS.approved, decidedAt: '2026-11-24T10:00:00Z', reviewer: 'Owen Price', risk: RISK_RATING.low },
  { id: 'silverbirch', reference: 'APP-2026-0396', entityName: 'Silverbirch Care', companyNumber: '11392275', town: 'Norwich', status: APPLICATION_STATUS.approved, decidedAt: '2026-11-20T15:00:00Z', reviewer: 'Nadia Karim', risk: RISK_RATING.medium },
  { id: 'redwood', reference: 'APP-2026-0393', entityName: 'Redwood Freight', companyNumber: '13021468', town: 'Southampton', status: APPLICATION_STATUS.rejected, decidedAt: '2026-11-18T12:00:00Z', reviewer: 'Owen Price', risk: RISK_RATING.high },
  { id: 'lumen', reference: 'APP-2026-0391', entityName: 'Lumen Lighting', companyNumber: '12614759', town: 'Nottingham', status: APPLICATION_STATUS.approved, decidedAt: '2026-11-17T10:00:00Z', reviewer: 'Nadia Karim', risk: RISK_RATING.low },
]
