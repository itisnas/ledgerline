import { COMPANY_SEARCH_MIN, type ProblemCode } from '@/contract'
import { CODE_PROBLEM } from '@/domain/account/accounts'
import type { AccessRefusal } from '@/domain/banking/access'
import type { TransferRefusal } from '@/domain/banking/transfers'

/** Codes whose rule gives the words too, as they name the role or the account. */
export type RuleCode = AccessRefusal | TransferRefusal

/** Every other code, whose words are here. */
export type WordedCode = Exclude<ProblemCode, RuleCode>

/** The reason each gives, in words. Its status is the contract's (`PROBLEM_STATUS`). */
export const PROBLEM_TITLE: Record<WordedCode, string> = {
  invalid_request: 'The request doesn’t match the API',
  idempotency_key_missing: 'Missing Idempotency-Key header',
  search_too_short: `Type at least ${COMPANY_SEARCH_MIN} letters to search`,
  unknown_field: 'No such field',
  signed_out: 'You’re signed out',
  wrong_credentials: 'That email and password don’t match.',
  no_pending_sign_in: 'Sign in again',
  no_pending_sign_up: 'Sign up again',
  clients_only: 'Only clients can start an application',
  compliance_only: 'This is for Ledgerline’s compliance team',
  case_not_yours: 'Claim this case to verify and flag it',
  assign_needs_lead: 'Only a compliance lead can assign cases',
  override_needs_lead: 'Only a compliance lead can override the rating',
  approval_needs_lead: 'One of the two approvals must come from a compliance lead',
  approval_needs_someone_else: 'Someone else must give the second approval',
  account_not_found: 'No such account',
  application_not_found: 'No such application',
  entity_not_found: 'No such entity',
  live_account_not_found: 'No such live account',
  payment_not_found: 'No such payment',
  person_not_found: 'No such person on this application',
  preview_not_found: 'This entity has no preview',
  request_not_found: 'No such request',
  screening_hit_not_found: 'No such screening hit',
  statement_not_found: 'No such statement',
  transaction_not_found: 'No such transaction',
  application_already_sent: 'Already sent to compliance',
  application_not_editable: 'This application can’t be changed now',
  application_not_sent_back: 'Not waiting on you',
  case_already_claimed: 'Someone has already claimed this case',
  case_decided: 'This case is decided',
  case_has_approval: 'The rating can’t change once the case has an approval',
  case_sent_back: 'This case is waiting on the client',
  email_taken: 'An account with this email already exists.',
  cannot_send_yourself_id_check: 'You verify your own identity in Section 5',
  id_check_under_way: 'This ID check is already in progress',
  id_check_verified: 'This ID check is already verified',
  cannot_remove_yourself: 'You can’t take yourself off the application',
  idempotency_key_in_use: 'The first request with this Idempotency-Key is still running',
  request_decided: 'This request is decided',
  screening_hit_resolved: 'This hit is already resolved',
  version_out_of_date: 'Changed since you last loaded it',
  case_not_ready: 'Verify every section and resolve every hit first',
  company_not_registered: 'That company isn’t on the Companies House register',
  file_not_accepted: 'A file can’t be uploaded',
  id_check_incomplete: 'Your identity check isn’t finished',
  idempotency_key_reused: 'This Idempotency-Key was already used for another request',
  nothing_flagged: 'Flag something for the client to do first',
  person_invalid: 'Some details need fixing',
  requests_unanswered: 'Answer every request first',
  not_a_reviewer: 'That person isn’t on the compliance team',
  sections_incomplete: 'Finish every section first',
  sub_account_cannot_be_parent: 'A sub-account can’t have sub-accounts of its own',
  code_malformed: CODE_PROBLEM,
  version_missing: 'Missing If-Match header',
  internal_error: 'Internal server error',
  bad_gateway: 'Bad gateway',
  unavailable: 'Service unavailable',
  timed_out: 'The request timed out',
}
