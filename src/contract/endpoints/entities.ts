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
import { ActivityEvent, Entity, EntitySummary } from '../entities.ts'
import { Payment, PageOfPayments, PaymentsQuery } from '../payments.ts'
import { EntityPreview } from '../preview.ts'
import { RECENT_ACTIVITY } from '../shared.ts'
import { Statement, StatementListing } from '../statements.ts'
import { Trade } from '../trades.ts'
import { PageOfTransactions, TransactionDetails, TransactionLine, TransactionsQuery } from '../transactions.ts'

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
    summary: 'A live entity’s bank accounts; none until it goes live. 404 for an entity the user can’t see.',
    response: z.array(AccountListing),
  } satisfies AnyEndpoint,
  entitySummary: {
    method: 'GET',
    path: '/entities/:id/summary',
    access: 'signed_in',
    summary:
      'How many accounts a live entity has, so its account frames are drawn from the first frame, how many payments each Payments tab shows, and the currencies they pay in. Critical data: fast. 404 for an entity the user can’t see.',
    response: EntitySummary,
  } satisfies AnyEndpoint,
  entityPreview: {
    method: 'GET',
    path: '/entities/:id/preview',
    access: 'signed_in',
    summary:
      'Sample accounts, payments and trades for an entity still in onboarding. Critical data: fast. 404 for a live, inactive or rejected one, or an entity the user can’t see.',
    response: EntityPreview,
  } satisfies AnyEndpoint,
  entityPayments: {
    method: 'GET',
    path: '/entities/:id/payments',
    access: 'signed_in',
    summary:
      'A page of a live entity’s payments; a bulk batch is one of them, holding its own. 400 for a query that isn’t one, 404 for an entity the user can’t see.',
    query: PaymentsQuery,
    response: PageOfPayments,
  } satisfies AnyEndpoint,
  entityPayment: {
    method: 'GET',
    path: '/entities/:id/payments/:paymentId',
    access: 'signed_in',
    summary: 'One payment or bulk batch. 404 for one the entity didn’t make, or an entity the user can’t see.',
    response: Payment,
  } satisfies AnyEndpoint,
  entityTrades: {
    method: 'GET',
    path: '/entities/:id/trades',
    access: 'signed_in',
    summary: 'A live entity’s trades, the last booked first. 404 for an entity the user can’t see.',
    response: z.array(Trade),
  } satisfies AnyEndpoint,
  entityTransactions: {
    method: 'GET',
    path: '/entities/:id/transactions',
    access: 'signed_in',
    summary:
      'A page of the ledger lines across the entity’s accounts, the latest first, each with the balance it left. 400 for a query that isn’t one, 404 for an entity the user can’t see.',
    query: TransactionsQuery,
    response: PageOfTransactions,
  } satisfies AnyEndpoint,
  entityTransaction: {
    method: 'GET',
    path: '/entities/:id/transactions/:transactionId',
    access: 'signed_in',
    summary:
      'One ledger line, with who paid in, from where and how. 404 for one not in the entity’s ledger, or an entity the user can’t see.',
    response: TransactionDetails,
  } satisfies AnyEndpoint,
  accountStatements: {
    method: 'GET',
    path: '/entities/:id/accounts/:accountId/statements',
    access: 'signed_in',
    summary:
      'The months an account has statements for, the latest first: this one, back to its first transaction’s. 404 for an account the entity doesn’t hold, or an entity the user can’t see.',
    response: z.array(StatementListing),
  } satisfies AnyEndpoint,
  accountStatement: {
    method: 'GET',
    path: '/entities/:id/accounts/:accountId/statements/:month',
    access: 'signed_in',
    summary:
      'An account’s month, e.g. "2026-12", in every currency it holds. 404 for a month it has no statement for, an account the entity doesn’t hold, or an entity the user can’t see.',
    response: Statement,
  } satisfies AnyEndpoint,
  virtualIbanRequests: {
    method: 'GET',
    path: '/entities/:id/virtual-iban-requests',
    access: 'signed_in',
    summary: 'The entity’s virtual IBAN requests in review or rejected, oldest first; an approved one is an account.',
    response: z.array(VirtualIbanRequest),
  } satisfies AnyEndpoint,
  requestVirtualIban: {
    method: 'POST',
    path: '/entities/:id/virtual-iban-requests',
    access: 'signed_in',
    summary:
      'Ask for a new account with its own IBAN; it waits as `pending` for compliance. 403 unless an Administrator of an active entity.',
    body: RequestVirtualIban,
    response: VirtualIbanRequest,
  } satisfies AnyEndpoint,
  internalTransfer: {
    method: 'POST',
    path: '/internal-transfers',
    access: 'signed_in',
    summary:
      'Move money between two accounts at once, with a ledger line in each; answers with the sending account’s line. 403 unless the user may make payments on both sides; 404 for an account the user can’t see; 422 for the same account twice, unrelated entities, a currency the sender doesn’t hold or more than it has available.',
    body: InternalTransfer,
    response: TransactionLine,
  } satisfies AnyEndpoint,
  entitySubAccounts: {
    method: 'GET',
    path: '/entities/:id/sub-accounts',
    access: 'signed_in',
    summary:
      'A parent entity’s sub-accounts, in the order they opened; none for any other. 404 for an entity the user can’t see.',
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
    summary:
      'Ask for a sub-account under one of the user’s entities; it waits as `pending` for compliance. 403 unless an Administrator of an active entity; 422 under a sub-account; 404 for an entity the user can’t see.',
    body: RequestSubAccount,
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
