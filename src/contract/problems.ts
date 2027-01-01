import { z } from 'zod'

/** Every reason the API says no. Once published a code keeps its meaning; what its title says can change. */
export const ProblemCode = z
  .enum([
    'invalid_request',
    'idempotency_key_missing',
    'search_too_short',
    'unknown_field',
    'signed_out',
    'wrong_credentials',
    'no_pending_sign_in',
    'no_pending_sign_up',
    'role_not_allowed',
    'entity_inactive',
    'entity_not_live',
    'clients_only',
    'compliance_only',
    'case_not_yours',
    'assign_needs_lead',
    'override_needs_lead',
    'approval_needs_lead',
    'approval_needs_someone_else',
    'account_not_found',
    'application_not_found',
    'entity_not_found',
    'live_account_not_found',
    'payment_not_found',
    'person_not_found',
    'preview_not_found',
    'request_not_found',
    'screening_hit_not_found',
    'statement_not_found',
    'transaction_not_found',
    'application_already_sent',
    'application_not_editable',
    'application_not_sent_back',
    'case_already_claimed',
    'case_decided',
    'case_has_approval',
    'case_sent_back',
    'email_taken',
    'cannot_send_yourself_id_check',
    'id_check_under_way',
    'id_check_verified',
    'cannot_remove_yourself',
    'idempotency_key_in_use',
    'request_decided',
    'screening_hit_resolved',
    'version_out_of_date',
    'case_not_ready',
    'company_not_registered',
    'file_not_accepted',
    'id_check_incomplete',
    'idempotency_key_reused',
    'nothing_flagged',
    'person_invalid',
    'requests_unanswered',
    'not_a_reviewer',
    'sections_incomplete',
    'sub_account_cannot_be_parent',
    'transfer_to_same_account',
    'transfer_outside_family',
    'currency_not_held',
    'insufficient_funds',
    'code_malformed',
    'version_missing',
    'internal_error',
    'bad_gateway',
    'unavailable',
    'timed_out',
  ])
  .describe('Why the request was refused, or failed. Read this, never the title.')
export type ProblemCode = z.infer<typeof ProblemCode>

/** Every code by name, for whoever sends or checks one: `PROBLEM_CODE.email_taken`. */
export const PROBLEM_CODE = ProblemCode.enum

export const Problem = z
  .object({
    code: ProblemCode,
    title: z.string().describe('The reason in words, for people. It can change.'),
    status: z.number().int(),
    detail: z.string().optional(),
    errors: z.record(z.string(), z.string()).optional().describe('Field paths to messages, for forms.'),
  })
  .describe('RFC 9457 problem details, with a code. Every error response uses this shape.')
export type Problem = z.infer<typeof Problem>
