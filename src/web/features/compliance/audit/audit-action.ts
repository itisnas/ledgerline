import type { AuditAction } from '@/contract'

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  submitted: 'Submitted',
  claimed: 'Claimed',
  assigned: 'Assigned',
  field_verified: 'Field verified',
  field_flagged: 'Field flagged',
  hit_resolved: 'Hit resolved',
  risk_overridden: 'Risk overridden',
  information_requested: 'Information requested',
  client_resubmitted: 'Client resubmitted',
  approved: 'Approved',
  rejected: 'Rejected',
}
