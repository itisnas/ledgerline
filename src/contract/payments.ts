import { z } from 'zod'
import { Currency } from './onboarding.ts'
import { IsoDate, IsoDateTime } from './shared.ts'

export const PaymentStatus = z.enum([
  'Draft',
  'Awaiting approval',
  'Approved',
  'Scheduled',
  'Processing',
  'Sent',
  'Completed',
  'Failed',
  'Rejected',
  'Cancelled',
])
export type PaymentStatus = z.infer<typeof PaymentStatus>

/** Who one payment goes to, how much, and from which currency. */
const PaidTo = z.object({
  payee: z.string(),
  payeeAccount: z
    .string()
    .describe('As the payee’s bank writes it: an IBAN, a UK sort code and account number, or an account number.'),
  city: z.string().describe('The payee’s.'),
  country: z.string().length(2).describe('The payee’s, as the table writes it, e.g. "DE", or "UK".'),
  fromCurrency: Currency.describe('The balance it is paid from; it converts when this isn’t `currency`.'),
  amount: z.number().int().describe('What the payee receives, in minor units of `currency`.'),
  currency: Currency,
  reference: z.string(),
})

/** What a payment and a batch both have. */
const PaymentRecord = z.object({
  id: z.string().describe('E.g. "PAY-10482", or "BATCH-2207" for a bulk batch.'),
  entityId: z.string(),
  accountId: z.string().describe('The account it is paid from.'),
  status: PaymentStatus,
  createdBy: z.string().describe('Their name.'),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime,
})

export const SinglePayment = PaymentRecord.extend({
  ...PaidTo.shape,
  kind: z.literal('Single'),
  scheduledFor: IsoDate.optional().describe('Scheduled only: the day it goes.'),
}).describe('One payment to one payee.')
export type SinglePayment = z.infer<typeof SinglePayment>

export const BulkPayment = PaymentRecord.extend({
  kind: z.literal('Bulk'),
  payee: z.string().describe('The batch’s own name.'),
  reference: z.string(),
  amount: z
    .number()
    .int()
    .describe('What its payments in `currency` come to, in minor units. Those in other currencies are not in it.'),
  currency: Currency.describe('The main one of the currencies it pays in.'),
  payments: z.array(PaidTo).describe('In the order they were uploaded.'),
}).describe('Many payments uploaded together, approved as one and counted as one.')
export type BulkPayment = z.infer<typeof BulkPayment>

export const Payment = z.discriminatedUnion('kind', [SinglePayment, BulkPayment]).describe('Money an entity sends.')
export type Payment = z.infer<typeof Payment>

export const PaymentCounts = z
  .object({
    all: z.number().int(),
    awaitingApproval: z.number().int().describe('Whoever created them, unlike what waits for the user’s approval.'),
    scheduled: z.number().int(),
    drafts: z.number().int(),
    failed: z.number().int(),
  })
  .describe('How many payments each tab of the Payments page shows; a bulk batch is one.')
export type PaymentCounts = z.infer<typeof PaymentCounts>
