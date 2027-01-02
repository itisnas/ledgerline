import { z } from 'zod'
import {
  AccountListing,
  InternalTransfer,
  RequestSubAccount,
  RequestVirtualIban,
  SubAccount,
  SubAccountRequest,
  VirtualIbanRequest,
} from '../accounts.ts'
import type { AnyEndpoint } from '../endpoint.ts'
import { PROBLEM_CODE } from '../problems.ts'
import { ActivityEvent, Entity, EntitySummary } from '../entities.ts'
import { PageOfPayees, Payee, PayeesQuery } from '../payees.ts'
import { PaymentDetails, PageOfPayments, PaymentsQuery } from '../payments.ts'
import { EntityPreview } from '../preview.ts'
import { RECENT_ACTIVITY } from '../shared.ts'
import { Statement, StatementListing } from '../statements.ts'
import { Trade } from '../trades.ts'
import { PageOfTransactions, TransactionDetails, TransactionLine, TransactionsQuery } from '../transactions.ts'

/** Why money or accounts can’t be touched: the user’s role, or the state of the entity. */
const NOT_PERMITTED = [PROBLEM_CODE.role_not_allowed, PROBLEM_CODE.entity_inactive, PROBLEM_CODE.entity_not_live]

/** The user’s entities, and each one’s accounts and money. */
export const entityEndpoints = {
  entities: {
    method: 'GET',
    path: '/entities',
    access: 'signed_in',
    summary: 'Every entity the signed-in user can see, in the dashboard’s order.',
    response: z.array(Entity),
  } satisfies AnyEndpoint,
  entityAccounts: {
    method: 'GET',
    path: '/entities/:id/accounts',
    access: 'signed_in',
    summary: 'A live entity’s bank accounts; none until it goes live.',
    errors: [PROBLEM_CODE.entity_not_found],
    response: z.array(AccountListing),
  } satisfies AnyEndpoint,
  entitySummary: {
    method: 'GET',
    path: '/entities/:id/summary',
    access: 'signed_in',
    summary:
      'How many accounts a live entity has, so its account frames are drawn from the first frame, how many payments each Payments tab shows, the currencies they pay in, and how many payees it has saved and where. Critical data: fast.',
    errors: [PROBLEM_CODE.entity_not_found],
    response: EntitySummary,
  } satisfies AnyEndpoint,
  entityPreview: {
    method: 'GET',
    path: '/entities/:id/preview',
    access: 'signed_in',
    summary: 'Sample accounts, payments, payees and trades for an entity still in onboarding. Critical data: fast.',
    errors: [PROBLEM_CODE.entity_not_found, PROBLEM_CODE.preview_not_found],
    response: EntityPreview,
  } satisfies AnyEndpoint,
  entityPayments: {
    method: 'GET',
    path: '/entities/:id/payments',
    access: 'signed_in',
    summary: 'A page of a live entity’s payments; a bulk batch is one of them, holding its own.',
    query: PaymentsQuery,
    errors: [PROBLEM_CODE.entity_not_found],
    response: PageOfPayments,
  } satisfies AnyEndpoint,
  entityPayment: {
    method: 'GET',
    path: '/entities/:id/payments/:paymentId',
    access: 'signed_in',
    summary: 'One payment or bulk batch, with its history and approvals; a single payment, its bank details too.',
    errors: [PROBLEM_CODE.entity_not_found, PROBLEM_CODE.payment_not_found],
    response: PaymentDetails,
  } satisfies AnyEndpoint,
  entityPayees: {
    method: 'GET',
    path: '/entities/:id/payees',
    access: 'signed_in',
    summary: 'A page of a live entity’s saved payees, by name, their bank details masked.',
    query: PayeesQuery,
    errors: [PROBLEM_CODE.entity_not_found],
    response: PageOfPayees,
  } satisfies AnyEndpoint,
  deletePayee: {
    method: 'DELETE',
    path: '/entities/:id/payees/:payeeId',
    access: 'signed_in',
    summary:
      'Take a payee off the saved ones, unless a payment to it is open; answers with the payee, and the same again when repeated. Payments to it keep their own copy of its details.',
    errors: [
      PROBLEM_CODE.entity_not_found,
      ...NOT_PERMITTED,
      PROBLEM_CODE.payee_not_found,
      PROBLEM_CODE.payee_has_open_payments,
    ],
    response: Payee,
  } satisfies AnyEndpoint,
  restorePayee: {
    method: 'POST',
    path: '/entities/:id/payees/:payeeId/restore',
    access: 'signed_in',
    summary: 'Undo deleting a payee; answers with the payee, whether or not it was deleted.',
    errors: [PROBLEM_CODE.entity_not_found, ...NOT_PERMITTED, PROBLEM_CODE.payee_not_found],
    response: Payee,
  } satisfies AnyEndpoint,
  entityTrades: {
    method: 'GET',
    path: '/entities/:id/trades',
    access: 'signed_in',
    summary: 'A live entity’s trades, the last booked first.',
    errors: [PROBLEM_CODE.entity_not_found],
    response: z.array(Trade),
  } satisfies AnyEndpoint,
  entityTransactions: {
    method: 'GET',
    path: '/entities/:id/transactions',
    access: 'signed_in',
    summary:
      'A page of the ledger lines across the entity’s accounts, the latest first, each with the balance it left.',
    query: TransactionsQuery,
    errors: [PROBLEM_CODE.entity_not_found],
    response: PageOfTransactions,
  } satisfies AnyEndpoint,
  entityTransaction: {
    method: 'GET',
    path: '/entities/:id/transactions/:transactionId',
    access: 'signed_in',
    summary: 'One ledger line, with who paid in, from where and how.',
    errors: [PROBLEM_CODE.entity_not_found, PROBLEM_CODE.transaction_not_found],
    response: TransactionDetails,
  } satisfies AnyEndpoint,
  accountStatements: {
    method: 'GET',
    path: '/entities/:id/accounts/:accountId/statements',
    access: 'signed_in',
    summary: 'The months an account has statements for, the latest first: this one, back to its first transaction’s.',
    errors: [PROBLEM_CODE.entity_not_found, PROBLEM_CODE.account_not_found],
    response: z.array(StatementListing),
  } satisfies AnyEndpoint,
  accountStatement: {
    method: 'GET',
    path: '/entities/:id/accounts/:accountId/statements/:month',
    access: 'signed_in',
    summary: 'An account’s month, e.g. "2026-12", in every currency it holds.',
    errors: [PROBLEM_CODE.entity_not_found, PROBLEM_CODE.account_not_found, PROBLEM_CODE.statement_not_found],
    response: Statement,
  } satisfies AnyEndpoint,
  virtualIbanRequests: {
    method: 'GET',
    path: '/entities/:id/virtual-iban-requests',
    access: 'signed_in',
    summary: 'The entity’s virtual IBAN requests in review or rejected, oldest first; an approved one is an account.',
    errors: [PROBLEM_CODE.entity_not_found],
    response: z.array(VirtualIbanRequest),
  } satisfies AnyEndpoint,
  requestVirtualIban: {
    method: 'POST',
    path: '/entities/:id/virtual-iban-requests',
    access: 'signed_in',
    creates: true,
    summary:
      'Ask for a new account with its own IBAN; it waits as `pending` for compliance. Only an Administrator of an active entity may ask.',
    body: RequestVirtualIban,
    errors: [PROBLEM_CODE.entity_not_found, ...NOT_PERMITTED],
    response: VirtualIbanRequest,
  } satisfies AnyEndpoint,
  internalTransfer: {
    method: 'POST',
    path: '/internal-transfers',
    access: 'signed_in',
    creates: true,
    summary:
      'Move money between two accounts at once, with a ledger line in each; answers with the sending account’s line. The user must be allowed to make payments on both sides.',
    body: InternalTransfer,
    errors: [
      PROBLEM_CODE.account_not_found,
      ...NOT_PERMITTED,
      PROBLEM_CODE.transfer_to_same_account,
      PROBLEM_CODE.transfer_outside_family,
      PROBLEM_CODE.currency_not_held,
      PROBLEM_CODE.insufficient_funds,
    ],
    response: TransactionLine,
  } satisfies AnyEndpoint,
  entitySubAccounts: {
    method: 'GET',
    path: '/entities/:id/sub-accounts',
    access: 'signed_in',
    summary: 'A parent entity’s sub-accounts, in the order they opened; none for any other.',
    errors: [PROBLEM_CODE.entity_not_found],
    response: z.array(SubAccount),
  } satisfies AnyEndpoint,
  subAccountRequests: {
    method: 'GET',
    path: '/sub-account-requests',
    access: 'signed_in',
    summary:
      'The sub-accounts asked for under any of the user’s entities, in review or rejected, oldest first; an approved one is an entity.',
    response: z.array(SubAccountRequest),
  } satisfies AnyEndpoint,
  requestSubAccount: {
    method: 'POST',
    path: '/sub-account-requests',
    access: 'signed_in',
    creates: true,
    summary:
      'Ask for a sub-account under one of the user’s entities; it waits as `pending` for compliance. Only an Administrator of an active entity may ask.',
    body: RequestSubAccount,
    errors: [PROBLEM_CODE.entity_not_found, ...NOT_PERMITTED, PROBLEM_CODE.sub_account_cannot_be_parent],
    response: SubAccountRequest,
  } satisfies AnyEndpoint,
  activity: {
    method: 'GET',
    path: '/activity',
    access: 'signed_in',
    summary: `The ${RECENT_ACTIVITY} newest events across the user’s entities.`,
    response: z.array(ActivityEvent),
  } satisfies AnyEndpoint,
}
