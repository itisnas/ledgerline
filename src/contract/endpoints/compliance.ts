import { z } from 'zod'
import {
  AddNoteRequest,
  ApproveRequest,
  AssignRequest,
  AuditQuery,
  CaseFile,
  ChecksRequest,
  OverrideRiskRequest,
  PageOfAudit,
  QueuedRequest,
  QueueItem,
  RejectQueuedRequest,
  RejectRequest,
  ResolveHitRequest,
  Reviewer,
  SendInfoRequest,
} from '../compliance.ts'
import { Person } from '../session.ts'
import type { AnyEndpoint } from '../endpoint.ts'
import { PROBLEM_CODE } from '../problems.ts'

/** Why a case can’t be worked on: there is none, someone else holds it, or it is decided. */
const NOT_REVIEWING = [PROBLEM_CODE.application_not_found, PROBLEM_CODE.case_not_yours, PROBLEM_CODE.case_decided]

/** The Compliance console’s, for Ledgerline staff. */
export const complianceEndpoints = {
  complianceQueue: {
    method: 'GET',
    path: '/compliance/queue',
    access: 'compliance',
    summary: 'Every submitted application, for the compliance console’s overview and queue.',
    response: z.array(QueueItem),
  } satisfies AnyEndpoint,
  complianceCase: {
    method: 'GET',
    path: '/compliance/applications/:id',
    access: 'compliance',
    summary:
      'One case for the review workspace: the application, the checks on its fields and its company on the register.',
    errors: [PROBLEM_CODE.application_not_found],
    response: CaseFile,
  } satisfies AnyEndpoint,
  checkFields: {
    method: 'POST',
    path: '/compliance/applications/:id/checks',
    access: 'compliance',
    summary: 'Verify or flag fields; a field’s new check replaces its old one. A flag needs a message.',
    body: ChecksRequest,
    errors: [...NOT_REVIEWING, PROBLEM_CODE.unknown_field],
    response: CaseFile,
  } satisfies AnyEndpoint,
  resolveHit: {
    method: 'POST',
    path: '/compliance/screening-hits/:id/resolve',
    access: 'compliance',
    summary: 'Resolve a screening hit as a false positive or a true match, with a note.',
    body: ResolveHitRequest,
    errors: [PROBLEM_CODE.screening_hit_not_found, ...NOT_REVIEWING, PROBLEM_CODE.screening_hit_resolved],
    response: CaseFile,
  } satisfies AnyEndpoint,
  overrideRisk: {
    method: 'POST',
    path: '/compliance/applications/:id/risk-override',
    access: 'compliance',
    summary: 'Set the case’s risk rating in place of the automatic one, with a reason.',
    body: OverrideRiskRequest,
    errors: [
      PROBLEM_CODE.application_not_found,
      PROBLEM_CODE.override_needs_lead,
      PROBLEM_CODE.case_decided,
      PROBLEM_CODE.case_has_approval,
    ],
    response: CaseFile,
  } satisfies AnyEndpoint,
  requestInfo: {
    method: 'POST',
    path: '/compliance/applications/:id/info-requests',
    access: 'compliance',
    summary:
      'Send every flagged field to the client as one request, with an optional note. The application becomes `more_information_needed`.',
    body: SendInfoRequest,
    errors: [...NOT_REVIEWING, PROBLEM_CODE.case_sent_back, PROBLEM_CODE.nothing_flagged],
    response: CaseFile,
  } satisfies AnyEndpoint,
  approveApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/approve',
    access: 'compliance',
    summary:
      'Approve with a decision note. The first approval comes from the reviewer who holds the case. A High risk case needs a second approval, from someone else, and one of the two comes from a lead; the last approval makes it `approved`, then `active` 5 seconds later with three GBP accounts. Every section must be verified and every hit resolved, with no true sanctions match.',
    body: ApproveRequest,
    errors: [
      ...NOT_REVIEWING,
      PROBLEM_CODE.case_sent_back,
      PROBLEM_CODE.case_not_ready,
      PROBLEM_CODE.approval_needs_lead,
      PROBLEM_CODE.approval_needs_someone_else,
    ],
    response: CaseFile,
  } satisfies AnyEndpoint,
  rejectApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/reject',
    access: 'compliance',
    summary: 'Reject for good, with a reason, an explanation the client sees word for word and an internal note.',
    body: RejectRequest,
    errors: [...NOT_REVIEWING, PROBLEM_CODE.case_sent_back],
    response: CaseFile,
  } satisfies AnyEndpoint,
  addNote: {
    method: 'POST',
    path: '/compliance/applications/:id/notes',
    access: 'compliance',
    summary: 'Add an internal note to a case. The client never sees it. Any of the compliance team may add one.',
    body: AddNoteRequest,
    errors: [PROBLEM_CODE.application_not_found],
    response: CaseFile,
  } satisfies AnyEndpoint,
  complianceAudit: {
    method: 'GET',
    path: '/compliance/audit',
    access: 'compliance',
    summary: 'A page of every action on every case, the newest first unless asked otherwise.',
    query: AuditQuery,
    response: PageOfAudit,
  } satisfies AnyEndpoint,
  complianceAuditPeople: {
    method: 'GET',
    path: '/compliance/audit/people',
    access: 'compliance',
    summary: 'Everyone who did something in the audit log, clients too, by name.',
    response: z.array(Person),
  } satisfies AnyEndpoint,
  complianceRequests: {
    method: 'GET',
    path: '/compliance/requests',
    access: 'compliance',
    summary: 'Every live entity’s requests for a sub-account or a virtual IBAN, decided ones too, newest first.',
    response: z.array(QueuedRequest),
  } satisfies AnyEndpoint,
  approveRequest: {
    method: 'POST',
    path: '/compliance/requests/:id/approve',
    access: 'compliance',
    summary:
      'Open what was asked for at once: a sub-account with an empty Main account, or an account with a new IBAN.',
    errors: [PROBLEM_CODE.request_not_found, PROBLEM_CODE.request_decided],
    response: QueuedRequest,
  } satisfies AnyEndpoint,
  rejectRequest: {
    method: 'POST',
    path: '/compliance/requests/:id/reject',
    access: 'compliance',
    summary: 'Turn a request down for good, with a reason for the client.',
    body: RejectQueuedRequest,
    errors: [PROBLEM_CODE.request_not_found, PROBLEM_CODE.request_decided],
    response: QueuedRequest,
  } satisfies AnyEndpoint,
  complianceReviewers: {
    method: 'GET',
    path: '/compliance/reviewers',
    access: 'compliance',
    summary: 'The compliance team, for “Assign to…”.',
    response: z.array(Reviewer),
  } satisfies AnyEndpoint,
  claimApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/claim',
    access: 'compliance',
    summary: 'Take an unassigned case: `in_review`, with the signed-in reviewer, on both sides.',
    errors: [PROBLEM_CODE.application_not_found, PROBLEM_CODE.case_decided, PROBLEM_CODE.case_already_claimed],
    response: QueueItem,
  } satisfies AnyEndpoint,
  assignApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/assign',
    access: 'compliance',
    summary: 'Give a case to a reviewer; an unassigned one goes into review.',
    body: AssignRequest,
    errors: [
      PROBLEM_CODE.application_not_found,
      PROBLEM_CODE.assign_needs_lead,
      PROBLEM_CODE.not_a_reviewer,
      PROBLEM_CODE.case_decided,
    ],
    response: QueueItem,
  } satisfies AnyEndpoint,
}
