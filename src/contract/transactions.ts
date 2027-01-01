import { z } from 'zod'
import { Currency } from './onboarding.ts'
import { IsoDate, IsoDateTime, PageQuery, pageSchema } from './shared.ts'

export const TransactionType = z
  .enum(['payment_out', 'payment_in', 'fx_sell', 'fx_buy', 'internal_transfer', 'fee'])
  .describe('What moved the money (spec: glossary).')
export type TransactionType = z.infer<typeof TransactionType>
export const TRANSACTION_TYPE = TransactionType.enum

export const Rail = z.enum(['faster_payments', 'sepa_credit_transfer', 'swift'])
export type Rail = z.infer<typeof Rail>
export const RAIL = Rail.enum

export const InboundDetails = z
  .object({
    payer: z.string(),
    payerIban: z.string().describe('Grouped in fours, e.g. "DE89 3704 0044 0532 0130 00".'),
    payerBank: z.string().describe('With where it is, e.g. "Hanse Handelsbank · Hamburg, Germany".'),
    rail: Rail.describe('How the money travelled.'),
  })
  .describe('Who paid in, from where and how (canvas TransactionsSheet).')
export type InboundDetails = z.infer<typeof InboundDetails>

export const Transaction = z
  .object({
    id: z.string(),
    entityId: z.string(),
    accountId: z.string(),
    at: IsoDateTime,
    description: z.string().describe('Who or what, e.g. "Corvo Logistics GmbH" or "Transfer to Contractors".'),
    type: TransactionType,
    reference: z.string(),
    amount: z.number().int().describe('In minor units of `currency`: positive in, negative out.'),
    currency: Currency,
    inbound: InboundDetails.optional().describe('On every `payment_in`, and nothing else.'),
  })
  .describe('One line of the ledger, from a movement of money.')
export type Transaction = z.infer<typeof Transaction>

export const TransactionDetails = Transaction.extend({
  balanceAfter: z.number().int().describe('What the account held in `currency` after it, in minor units.'),
}).describe('One line of the ledger, with who paid in.')
export type TransactionDetails = z.infer<typeof TransactionDetails>

export const TransactionLine = TransactionDetails.omit({ inbound: true }).describe(
  'One line of the ledger, as lists and statements have it: who paid in stays out, with their bank details.',
)
export type TransactionLine = z.infer<typeof TransactionLine>

/** Which of an entity's transactions to answer with; whatever is left out keeps every one. */
export const TransactionsQuery = PageQuery.extend({
  q: z.string().optional().describe('Found in the description or reference.'),
  accountId: z.string().optional(),
  currency: Currency.optional(),
  type: TransactionType.optional(),
  from: IsoDate.optional().describe('The first UK day, included.'),
  to: IsoDate.optional().describe('The last UK day, included.'),
})
export type TransactionsQuery = z.infer<typeof TransactionsQuery>

/** What a caller asks for; the rest takes its default. */
export type TransactionsAsked = Partial<TransactionsQuery>

export const PageOfTransactions = pageSchema(TransactionLine)
