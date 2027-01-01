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

/** The Compliance console’s, for Ledgerline staff. */
export const complianceEndpoints = {
  complianceQueue: {
    method: 'GET',
    path: '/compliance/queue',
    access: 'compliance',
    summary: 'Every submitted application, for the compliance console’s overview and queue. 403 for clients.',
    response: z.array(QueueItem),
  } satisfies AnyEndpoint,
  complianceCase: {
    method: 'GET',
    path: '/compliance/applications/:id',
    access: 'compliance',
    summary:
      'One case for the review workspace: the application, the checks on its fields and its company on the register. 404 for no submitted application; 403 for clients.',
    response: CaseFile,
  } satisfies AnyEndpoint,
  checkFields: {
    method: 'POST',
    path: '/compliance/applications/:id/checks',
    access: 'compliance',
    summary:
      'Verify or flag fields; a field’s new check replaces its old one. 403 unless the signed-in reviewer holds the case; 409 once it is decided; 400 for a flag with no message.',
    body: ChecksRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  resolveHit: {
    method: 'POST',
    path: '/compliance/screening-hits/:id/resolve',
    access: 'compliance',
    summary:
      'Resolve a screening hit as a false positive or a true match, with a note. 403 unless the signed-in reviewer holds the case; 409 once the hit is resolved or the case decided; 400 without a note; 404 for no such hit.',
    body: ResolveHitRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  overrideRisk: {
    method: 'POST',
    path: '/compliance/applications/:id/risk-override',
    access: 'compliance',
    summary:
      'Set the case’s risk rating in place of the automatic one, with a reason. 403 unless a compliance lead; 409 once the case is decided; 400 without a reason.',
    body: OverrideRiskRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  requestInfo: {
    method: 'POST',
    path: '/compliance/applications/:id/info-requests',
    access: 'compliance',
    summary:
      'Send every flagged field to the client as one request, with an optional note. The application becomes `more_information_needed`. 403 unless it is the reviewer’s case; 409 once sent back or decided; 422 with nothing flagged.',
    body: SendInfoRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  approveApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/approve',
    access: 'compliance',
    summary:
      'Approve with a decision note. A High risk case needs a second approval, from a lead who didn’t give the first; the last approval makes it `approved`, then `active` 5 seconds later with three GBP accounts. 403 unless the reviewer holds the case (or, for the second, is another lead); 422 while a section is unverified, a hit open or a sanctions match stands; 409 once sent back or decided.',
    body: ApproveRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  rejectApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/reject',
    access: 'compliance',
    summary:
      'Reject for good, with a reason, an explanation the client sees word for word and an internal note. 403 unless it is the reviewer’s case; 409 once sent back or decided.',
    body: RejectRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  addNote: {
    method: 'POST',
    path: '/compliance/applications/:id/notes',
    access: 'compliance',
    summary: 'Add an internal note to a case. The client never sees it. Any of the compliance team may add one.',
    body: AddNoteRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  complianceAudit: {
    method: 'GET',
    path: '/compliance/audit',
    access: 'compliance',
    summary:
      'A page of every action on every case, the newest first unless asked otherwise. 400 for a query that isn’t one, 403 for clients.',
    query: AuditQuery,
    response: PageOfAudit,
  } satisfies AnyEndpoint,
  complianceAuditPeople: {
    method: 'GET',
    path: '/compliance/audit/people',
    access: 'compliance',
    summary: 'Everyone who did something in the audit log, clients too, by name. 403 for clients.',
    response: z.array(Person),
  } satisfies AnyEndpoint,
  complianceRequests: {
    method: 'GET',
    path: '/compliance/requests',
    access: 'compliance',
    summary:
      'Every live entity’s requests for a sub-account or a virtual IBAN, decided ones too, newest first. 403 for clients.',
    response: z.array(QueuedRequest),
  } satisfies AnyEndpoint,
  approveRequest: {
    method: 'POST',
    path: '/compliance/requests/:id/approve',
    access: 'compliance',
    summary:
      'Open what was asked for at once: a sub-account with an empty Main account, or an account with a new IBAN. 409 once decided; 404 for no such request; 403 for clients.',
    response: QueuedRequest,
  } satisfies AnyEndpoint,
  rejectRequest: {
    method: 'POST',
    path: '/compliance/requests/:id/reject',
    access: 'compliance',
    summary:
      'Turn a request down for good, with a reason for the client. 400 without a reason; 409 once decided; 404 for no such request; 403 for clients.',
    body: RejectQueuedRequest,
    response: QueuedRequest,
  } satisfies AnyEndpoint,
  complianceReviewers: {
    method: 'GET',
    path: '/compliance/reviewers',
    access: 'compliance',
    summary: 'The compliance team, for “Assign to…”. 403 for clients.',
    response: z.array(Reviewer),
  } satisfies AnyEndpoint,
  claimApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/claim',
    access: 'compliance',
    summary:
      'Take an unassigned case: `in_review`, with the signed-in reviewer, on both sides. 409 once someone has claimed it; 404 for no submitted application; 403 for clients.',
    response: QueueItem,
  } satisfies AnyEndpoint,
  assignApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/assign',
    access: 'compliance',
    summary:
      'Give a case to a reviewer; an unassigned one goes into review. 403 unless the signed-in reviewer is a lead; 422 for no such reviewer; 409 once it is decided; 404 for no submitted application.',
    body: AssignRequest,
    response: QueueItem,
  } satisfies AnyEndpoint,
}
