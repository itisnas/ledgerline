import { COMPANY_SEARCH_MIN, type ProblemCode } from '@/contract'
import { CODE_PROBLEM } from '@/domain/account/accounts'
import type { AccessRefusal } from '@/domain/banking/access'
import type { TransferRefusal } from '@/domain/banking/transfers'

/** Codes whose rule gives the words too, as they name the role or the account. */
export type RuleCode = AccessRefusal | TransferRefusal

export const RULE_STATUS: Record<RuleCode, number> = {
  role_not_allowed: 403,
  entity_inactive: 403,
  entity_not_live: 403,
  transfer_to_same_account: 422,
  transfer_outside_family: 422,
  currency_not_held: 422,
  insufficient_funds: 422,
}

/** Every other code, whose words are here. */
export type WordedCode = Exclude<ProblemCode, RuleCode>

/** What each answers with: its status, and its reason in words. */
export const PROBLEMS: Record<WordedCode, { status: number; title: string }> = {
  invalid_request: { status: 400, title: 'The request doesn’t match the API' },
  idempotency_key_missing: { status: 400, title: 'Missing Idempotency-Key header' },
  search_too_short: { status: 400, title: `Type at least ${COMPANY_SEARCH_MIN} letters to search` },
  unknown_field: { status: 400, title: 'No such field' },
  signed_out: { status: 401, title: 'You’re signed out' },
  wrong_credentials: { status: 401, title: 'That email and password don’t match.' },
  no_pending_sign_in: { status: 401, title: 'Sign in again' },
  no_pending_sign_up: { status: 401, title: 'Sign up again' },
  clients_only: { status: 403, title: 'Only clients can start an application' },
  compliance_only: { status: 403, title: 'This is for Ledgerline’s compliance team' },
  case_not_yours: { status: 403, title: 'Claim this case to verify and flag it' },
  assign_needs_lead: { status: 403, title: 'Only a compliance lead can assign cases' },
  override_needs_lead: { status: 403, title: 'Only a compliance lead can override the rating' },
  approval_needs_lead: { status: 403, title: 'One of the two approvals must come from a compliance lead' },
  approval_needs_someone_else: { status: 403, title: 'Someone else must give the second approval' },
  account_not_found: { status: 404, title: 'No such account' },
  application_not_found: { status: 404, title: 'No such application' },
  entity_not_found: { status: 404, title: 'No such entity' },
  live_account_not_found: { status: 404, title: 'No such live account' },
  payment_not_found: { status: 404, title: 'No such payment' },
  person_not_found: { status: 404, title: 'No such person on this application' },
  preview_not_found: { status: 404, title: 'This entity has no preview' },
  request_not_found: { status: 404, title: 'No such request' },
  screening_hit_not_found: { status: 404, title: 'No such screening hit' },
  statement_not_found: { status: 404, title: 'No such statement' },
  transaction_not_found: { status: 404, title: 'No such transaction' },
  application_already_sent: { status: 409, title: 'Already sent to compliance' },
  application_not_editable: { status: 409, title: 'This application can’t be changed now' },
  application_not_sent_back: { status: 409, title: 'Not waiting on you' },
  case_already_claimed: { status: 409, title: 'Someone has already claimed this case' },
  case_decided: { status: 409, title: 'This case is decided' },
  case_has_approval: { status: 409, title: 'The rating can’t change once the case has an approval' },
  case_sent_back: { status: 409, title: 'This case is waiting on the client' },
  email_taken: { status: 409, title: 'An account with this email already exists.' },
  cannot_send_yourself_id_check: { status: 409, title: 'You verify your own identity in Section 5' },
  id_check_under_way: { status: 409, title: 'This ID check is already in progress' },
  id_check_verified: { status: 409, title: 'This ID check is already verified' },
  cannot_remove_yourself: { status: 409, title: 'You can’t take yourself off the application' },
  idempotency_key_in_use: { status: 409, title: 'The first request with this Idempotency-Key is still running' },
  request_decided: { status: 409, title: 'This request is decided' },
  screening_hit_resolved: { status: 409, title: 'This hit is already resolved' },
  version_out_of_date: { status: 412, title: 'Changed since you last loaded it' },
  case_not_ready: { status: 422, title: 'Verify every section and resolve every hit first' },
  company_not_registered: { status: 422, title: 'That company isn’t on the Companies House register' },
  file_not_accepted: { status: 422, title: 'A file can’t be uploaded' },
  id_check_incomplete: { status: 422, title: 'Your identity check isn’t finished' },
  idempotency_key_reused: { status: 422, title: 'This Idempotency-Key was already used for another request' },
  nothing_flagged: { status: 422, title: 'Flag something for the client to do first' },
  person_invalid: { status: 422, title: 'Some details need fixing' },
  requests_unanswered: { status: 422, title: 'Answer every request first' },
  not_a_reviewer: { status: 422, title: 'That person isn’t on the compliance team' },
  sections_incomplete: { status: 422, title: 'Finish every section first' },
  sub_account_cannot_be_parent: { status: 422, title: 'A sub-account can’t have sub-accounts of its own' },
  code_malformed: { status: 422, title: CODE_PROBLEM },
  version_missing: { status: 428, title: 'Missing If-Match header' },
  internal_error: { status: 500, title: 'Internal server error' },
  bad_gateway: { status: 502, title: 'Bad gateway' },
  unavailable: { status: 503, title: 'Service unavailable' },
  timed_out: { status: 504, title: 'The request timed out' },
}
