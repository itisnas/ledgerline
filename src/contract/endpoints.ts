import { z } from 'zod'
import {
  AccountListing,
  InternalTransfer,
  RequestVirtualIban,
  SubAccount,
  Transaction,
  VirtualIbanRequest,
} from './accounts.ts'
import { Payment } from './payments.ts'
import { Trade } from './trades.ts'
import { Application } from './applications.ts'
import {
  AddNoteRequest,
  ApproveRequest,
  AssignRequest,
  AuditEntry,
  CaseFile,
  ChecksRequest,
  OverrideRiskRequest,
  QueueItem,
  RejectRequest,
  ResolveHitRequest,
  SendInfoRequest,
  Reviewer,
} from './compliance.ts'
import { DemoHealth, DemoHealthUpdate, DemoModeSwitch, DemoSettings, DemoSettingsUpdate } from './demo.ts'
import { ActivityEvent, Entity, EntitySummary } from './entities.ts'
import {
  BusinessProfileAnswers,
  COMPANY_SEARCH_LIMIT,
  COMPANY_SEARCH_MIN,
  CompanyDetailsAnswers,
  EntityTypeAnswers,
  RegisteredCompany,
} from './onboarding.ts'
import { DeclarationsAnswers } from './declarations.ts'
import { DocumentsAnswers } from './documents.ts'
import { IdentityAnswers } from './identity.ts'
import { ID_CHECK_SECONDS, PersonDetails } from './people.ts'
import { RECENT_ACTIVITY } from './shared.ts'
import {
  CodeRequest,
  EmailChallenge,
  Health,
  Me,
  MfaChallenge,
  ResetLinkRequest,
  ResetLinkSent,
  SignInRequest,
  SignUpRequest,
} from './session.ts'

export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

/** A POST carries an Idempotency-Key, so sending it again never writes twice; the client, mock and OpenAPI read this. */
export const needsIdempotencyKey = (method: Method) => method === 'POST'

/** Every endpoint path is under this, relative to the site's base URL. */
export const API_PREFIX = 'api/v1'

/**
 * A path's `:name` parts, e.g. `:id` in "/applications/:id". The client, the mock and the OpenAPI document all read
 * paths with it.
 */
export const PATH_PARAM = /:(\w+)/g

/**
 * Values for a path's `:name` parts, e.g. { id: 'ent_qj6jqcqr' } for "/applications/:id", and for its query, e.g. { q: 'mu t' }.
 */
export type PathParams = Record<string, string>

/** One API endpoint: what it is called with and what it answers. Paths are under API_PREFIX. */
export type Endpoint<Result, Body = undefined> = {
  method: Method
  path: string
  summary: string
  /** The query string's parameter names, e.g. ['q']. Each is required. */
  query?: readonly string[]
  /** What the request body must be. Absent when it takes none. */
  body?: z.ZodType<Body>
  response: z.ZodType<Result>
}

/** An endpoint that takes a request body. */
export type EndpointWithBody<Result, Body> = Endpoint<Result, Body> & { body: z.ZodType<Body> }

/** Any endpoint. Each one below is checked against this, and keeps its own types from its schemas. */
export type AnyEndpoint = Endpoint<unknown, unknown>

export const endpoints = {
  signIn: {
    method: 'POST',
    path: '/auth/sign-in',
    summary: 'Check an email and password, then send a two-step verification code.',
    body: SignInRequest,
    response: MfaChallenge,
  } satisfies AnyEndpoint,
  mfaChallenge: {
    method: 'GET',
    path: '/auth/mfa',
    summary: 'The code waiting to be entered after a password sign-in. 401 if there is none.',
    response: MfaChallenge,
  } satisfies AnyEndpoint,
  verifyCode: {
    method: 'POST',
    path: '/auth/mfa',
    summary: 'Check the two-step verification code and start the session.',
    body: CodeRequest,
    response: Me,
  } satisfies AnyEndpoint,
  signOut: {
    method: 'POST',
    path: '/auth/sign-out',
    summary: 'End the session. Fine when nobody is signed in.',
    response: z.object({}),
  } satisfies AnyEndpoint,
  signUp: {
    method: 'POST',
    path: '/auth/sign-up',
    summary: 'Start an account, then email a code to confirm the address. 409 if the email already has one.',
    body: SignUpRequest,
    response: EmailChallenge,
  } satisfies AnyEndpoint,
  emailChallenge: {
    method: 'GET',
    path: '/auth/verify-email',
    summary: 'The email code waiting to be entered after sign-up. 401 if there is none.',
    response: EmailChallenge,
  } satisfies AnyEndpoint,
  verifyEmail: {
    method: 'POST',
    path: '/auth/verify-email',
    summary: 'Check the email code, create the account and start the session.',
    body: CodeRequest,
    response: Me,
  } satisfies AnyEndpoint,
  resendEmailCode: {
    method: 'POST',
    path: '/auth/verify-email/resend',
    summary: 'Email a new sign-up code. The old one stops working.',
    response: EmailChallenge,
  } satisfies AnyEndpoint,
  sendResetLink: {
    method: 'POST',
    path: '/auth/forgot-password',
    summary: 'Email a password reset link, if the address has an account. Answers the same either way.',
    body: ResetLinkRequest,
    response: ResetLinkSent,
  } satisfies AnyEndpoint,
  me: { method: 'GET', path: '/me', summary: 'The signed-in user.', response: Me } satisfies AnyEndpoint,
  health: {
    method: 'GET',
    path: '/health',
    summary: 'Backend health, per service.',
    response: Health,
  } satisfies AnyEndpoint,
  entities: {
    method: 'GET',
    path: '/entities',
    summary: 'Every entity the signed-in user can see, in the dashboard’s order.',
    response: z.array(Entity),
  } satisfies AnyEndpoint,
  entityAccounts: {
    method: 'GET',
    path: '/entities/:id/accounts',
    summary: 'A live entity’s bank accounts; none until it goes live. 404 for an entity the user can’t see.',
    response: z.array(AccountListing),
  } satisfies AnyEndpoint,
  entitySummary: {
    method: 'GET',
    path: '/entities/:id/summary',
    summary:
      'How many accounts a live entity has, so its account frames are drawn from the first frame. Critical data: fast. 404 for an entity the user can’t see.',
    response: EntitySummary,
  } satisfies AnyEndpoint,
  entityPayments: {
    method: 'GET',
    path: '/entities/:id/payments',
    summary:
      'A live entity’s payments, the last updated first; a bulk batch is one of them. 404 for an entity the user can’t see.',
    response: z.array(Payment),
  } satisfies AnyEndpoint,
  entityTrades: {
    method: 'GET',
    path: '/entities/:id/trades',
    summary: 'A live entity’s trades, the last booked first. 404 for an entity the user can’t see.',
    response: z.array(Trade),
  } satisfies AnyEndpoint,
  entityTransactions: {
    method: 'GET',
    path: '/entities/:id/transactions',
    summary: 'Every ledger line across the entity’s accounts, the latest first.',
    response: z.array(Transaction),
  } satisfies AnyEndpoint,
  virtualIbanRequests: {
    method: 'GET',
    path: '/entities/:id/virtual-iban-requests',
    summary: 'The entity’s virtual IBAN requests still with compliance, oldest first.',
    response: z.array(VirtualIbanRequest),
  } satisfies AnyEndpoint,
  requestVirtualIban: {
    method: 'POST',
    path: '/entities/:id/virtual-iban-requests',
    summary:
      'Ask for a new account with its own IBAN; it waits as Pending for compliance. 403 unless an Administrator of an active entity.',
    body: RequestVirtualIban,
    response: VirtualIbanRequest,
  } satisfies AnyEndpoint,
  internalTransfer: {
    method: 'POST',
    path: '/internal-transfers',
    summary:
      'Move money between two accounts at once, with a ledger line in each; answers with the sending account’s line. 403 unless the user may make payments on both sides; 404 for an account the user can’t see; 422 for the same account twice, unrelated entities, a currency the sender doesn’t hold or more than it has available.',
    body: InternalTransfer,
    response: Transaction,
  } satisfies AnyEndpoint,
  entitySubAccounts: {
    method: 'GET',
    path: '/entities/:id/sub-accounts',
    summary:
      'A parent entity’s sub-accounts, in the order they opened; none for any other. 404 for an entity the user can’t see.',
    response: z.array(SubAccount),
  } satisfies AnyEndpoint,
  applications: {
    method: 'GET',
    path: '/applications',
    summary: 'Every application the signed-in user has started.',
    response: z.array(Application),
  } satisfies AnyEndpoint,
  application: {
    method: 'GET',
    path: '/applications/:id',
    summary: 'One of the signed-in user’s applications. 404 if it isn’t theirs.',
    response: Application,
  } satisfies AnyEndpoint,
  startApplication: {
    method: 'POST',
    path: '/applications',
    summary:
      'Start a Draft application for a new entity, called “New entity” until its details are filled in. 403 for compliance staff.',
    response: Application,
  } satisfies AnyEndpoint,
  saveEntityType: {
    method: 'PUT',
    path: '/applications/:id/sections/entity-type',
    summary: 'Save Section 1, Entity type, complete or not. 409 once the application is with compliance.',
    body: EntityTypeAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  saveCompanyDetails: {
    method: 'PUT',
    path: '/applications/:id/sections/company-details',
    summary:
      'Save Section 2, Company details, complete or not. Picked from Companies House, the registered details are the register’s, whatever the body says. 422 for a company number not on the register; 409 once the application is with compliance.',
    body: CompanyDetailsAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  saveBusinessProfile: {
    method: 'PUT',
    path: '/applications/:id/sections/business-profile',
    summary: 'Save Section 3, Business profile, complete or not. 409 once the application is with compliance.',
    body: BusinessProfileAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  addPerson: {
    method: 'POST',
    path: '/applications/:id/people',
    summary:
      'Add a director, owner or signatory to Section 4, People. Their ID check starts Not sent. 409 once the application is with compliance.',
    body: PersonDetails,
    response: Application,
  } satisfies AnyEndpoint,
  updatePerson: {
    method: 'PUT',
    path: '/applications/:id/people/:personId',
    summary: 'Change a person’s details. 404 if they aren’t on the application; 409 once it is with compliance.',
    body: PersonDetails,
    response: Application,
  } satisfies AnyEndpoint,
  removePerson: {
    method: 'DELETE',
    path: '/applications/:id/people/:personId',
    summary: 'Take a person off the application. 409 for the signed-in user, or once it is with compliance.',
    response: Application,
  } satisfies AnyEndpoint,
  sendIdCheck: {
    method: 'POST',
    path: '/applications/:id/people/:personId/id-check',
    summary: `Email a person their ID check link: Link sent, then Verified (or Failed, per Demo controls) ${ID_CHECK_SECONDS} seconds later. 409 for the signed-in user, or for a check that is under way or verified.`,
    response: Application,
  } satisfies AnyEndpoint,
  saveDocuments: {
    method: 'PUT',
    path: '/applications/:id/sections/documents',
    summary:
      'Save Section 6, Documents, complete or not: upload or remove one. 422 for a file that isn’t a JPG, PNG or PDF, or is over 10 MB. 409 once the application is with compliance.',
    body: DocumentsAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  saveIdentity: {
    method: 'PUT',
    path: '/applications/:id/sections/identity',
    summary:
      'Save Section 5, Verify your identity, before it is submitted. A passport has no back. 422 for a file that isn’t JPG, PNG or PDF, or is over 10 MB; 409 once the check is submitted, or the application is with compliance.',
    body: IdentityAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  submitIdentity: {
    method: 'POST',
    path: '/applications/:id/identity',
    summary: `Submit the signed-in user’s identity check: Submitted, then Verified (or Failed, per Demo controls) ${ID_CHECK_SECONDS} seconds later. 422 naming what’s still missing; 409 for a check that is under way or verified.`,
    response: Application,
  } satisfies AnyEndpoint,
  saveDeclarations: {
    method: 'PUT',
    path: '/applications/:id/sections/declarations',
    summary:
      'Save Section 7’s declarations, confirmed or not. Complete once all three are confirmed. 409 once the application is with compliance.',
    body: DeclarationsAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  submitApplication: {
    method: 'POST',
    path: '/applications/:id/submit',
    summary:
      'Send the application to compliance: it becomes Submitted, and so does its entity. 422 naming the sections that aren’t complete; 409 once it is with compliance.',
    response: Application,
  } satisfies AnyEndpoint,
  resubmitApplication: {
    method: 'POST',
    path: '/applications/:id/resubmit',
    summary:
      'Send an application compliance sent back to its reviewer again: In review, with its requests closed. 422 while a request’s section still needs action; 409 unless it is waiting on more information.',
    response: Application,
  } satisfies AnyEndpoint,
  searchCompaniesHouse: {
    method: 'GET',
    path: '/companies-house/search',
    query: ['q'],
    summary: `Companies on the register whose name or number matches q, at most ${COMPANY_SEARCH_LIMIT}. 400 if q is shorter than ${COMPANY_SEARCH_MIN} letters.`,
    response: z.array(RegisteredCompany),
  } satisfies AnyEndpoint,
  activity: {
    method: 'GET',
    path: '/activity',
    summary: `The ${RECENT_ACTIVITY} newest events across the user’s entities.`,
    response: z.array(ActivityEvent),
  } satisfies AnyEndpoint,
  demoHealth: {
    method: 'GET',
    path: '/__demo/health',
    summary: 'Demo controls: how the mock backend is misbehaving.',
    response: DemoHealth,
  } satisfies AnyEndpoint,
  updateDemoHealth: {
    method: 'PUT',
    path: '/__demo/health',
    summary: 'Demo controls: change how the mock backend misbehaves.',
    body: DemoHealthUpdate,
    response: DemoHealth,
  } satisfies AnyEndpoint,
  demoSettings: {
    method: 'GET',
    path: '/__demo/settings',
    summary: 'Demo controls: presenter settings.',
    response: DemoSettings,
  } satisfies AnyEndpoint,
  updateDemoSettings: {
    method: 'PUT',
    path: '/__demo/settings',
    summary: 'Demo controls: change presenter settings.',
    body: DemoSettingsUpdate,
    response: DemoSettings,
  } satisfies AnyEndpoint,
  switchDemoMode: {
    method: 'POST',
    path: '/__demo/mode',
    summary:
      'Demo controls: sign in as the other side’s demo user, Nadia for the Compliance console or Andrew for the client app. 401 when signed out.',
    body: DemoModeSwitch,
    response: Me,
  } satisfies AnyEndpoint,
  resetDemo: {
    method: 'POST',
    path: '/__demo/reset',
    summary: 'Demo controls: back to the seed data. Whoever is signed in stays signed in.',
    response: DemoSettings,
  } satisfies AnyEndpoint,
  complianceQueue: {
    method: 'GET',
    path: '/compliance/queue',
    summary: 'Every submitted application, for the compliance console’s overview and queue. 403 for clients.',
    response: z.array(QueueItem),
  } satisfies AnyEndpoint,
  complianceCase: {
    method: 'GET',
    path: '/compliance/applications/:id',
    summary:
      'One case for the review workspace: the application, the checks on its fields and its company on the register. 404 for no submitted application; 403 for clients.',
    response: CaseFile,
  } satisfies AnyEndpoint,
  checkFields: {
    method: 'POST',
    path: '/compliance/applications/:id/checks',
    summary:
      'Verify or flag fields; a field’s new check replaces its old one. 403 unless the signed-in reviewer holds the case; 409 once it is decided; 400 for a flag with no message.',
    body: ChecksRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  resolveHit: {
    method: 'POST',
    path: '/compliance/screening-hits/:id/resolve',
    summary:
      'Resolve a screening hit as a false positive or a true match, with a note. 403 unless the signed-in reviewer holds the case; 409 once the hit is resolved or the case decided; 400 without a note; 404 for no such hit.',
    body: ResolveHitRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  overrideRisk: {
    method: 'POST',
    path: '/compliance/applications/:id/risk-override',
    summary:
      'Set the case’s risk rating in place of the automatic one, with a reason. 403 unless a compliance lead; 409 once the case is decided; 400 without a reason.',
    body: OverrideRiskRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  requestInfo: {
    method: 'POST',
    path: '/compliance/applications/:id/info-requests',
    summary:
      'Send every flagged field to the client as one request, with an optional note. The application becomes More information needed. 403 unless it is the reviewer’s case; 409 once sent back or decided; 422 with nothing flagged.',
    body: SendInfoRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  approveApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/approve',
    summary:
      'Approve with a decision note. A High risk case needs a second approval, from a lead who didn’t give the first; the last approval makes it Approved, then Active 5 seconds later with three GBP accounts. 403 unless the reviewer holds the case (or, for the second, is another lead); 422 while a section is unverified, a hit open or a sanctions match stands; 409 once sent back or decided.',
    body: ApproveRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  rejectApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/reject',
    summary:
      'Reject for good, with a reason, an explanation the client sees word for word and an internal note. 403 unless it is the reviewer’s case; 409 once sent back or decided.',
    body: RejectRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  addNote: {
    method: 'POST',
    path: '/compliance/applications/:id/notes',
    summary: 'Add an internal note to a case. The client never sees it. Any of the compliance team may add one.',
    body: AddNoteRequest,
    response: CaseFile,
  } satisfies AnyEndpoint,
  complianceAudit: {
    method: 'GET',
    path: '/compliance/audit',
    summary: 'Every action on every case, newest first, for the Audit log page. 403 for clients.',
    response: z.array(AuditEntry),
  } satisfies AnyEndpoint,
  complianceReviewers: {
    method: 'GET',
    path: '/compliance/reviewers',
    summary: 'The compliance team, for “Assign to…”. 403 for clients.',
    response: z.array(Reviewer),
  } satisfies AnyEndpoint,
  claimApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/claim',
    summary:
      'Take an unassigned case: In review, with the signed-in reviewer, on both sides. 409 once someone has claimed it; 404 for no submitted application; 403 for clients.',
    response: QueueItem,
  } satisfies AnyEndpoint,
  assignApplication: {
    method: 'POST',
    path: '/compliance/applications/:id/assign',
    summary:
      'Give a case to a reviewer; an unassigned one goes into review. 403 unless the signed-in reviewer is a lead; 422 for no such reviewer; 409 once it is decided; 404 for no submitted application.',
    body: AssignRequest,
    response: QueueItem,
  } satisfies AnyEndpoint,
}
