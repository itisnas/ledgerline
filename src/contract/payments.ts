import { z } from 'zod'
import { Currency } from './onboarding.ts'
import { Person } from './session.ts'
import { CountryCode, IsoDate, IsoDateTime, PageQuery, pageSchema, queryNumber } from './shared.ts'
import { Rail } from './transactions.ts'

export const PaymentStatus = z.enum([
  'draft',
  'awaiting_approval',
  'approved',
  'scheduled',
  'processing',
  'sent',
  'completed',
  'failed',
  'rejected',
  'cancelled',
])
export type PaymentStatus = z.infer<typeof PaymentStatus>
export const PAYMENT_STATUS = PaymentStatus.enum

export const PaymentKind = z.enum(['single', 'bulk'])
export const PAYMENT_KIND = PaymentKind.enum

/** Who one payment goes to, how much, and from which currency. */
export const PaidTo = z.object({
  payeeId: z
    .string()
    .optional()
    .describe('The saved payee it goes to, if any. Its name and bank details here are as they were when it was made.'),
  payee: z.string(),
  payeeAccount: z
    .string()
    .describe('As the payee’s bank writes it: an IBAN, a UK sort code and account number, or an account number.'),
  city: z.string().describe('The payee’s.'),
  country: CountryCode,
  fromCurrency: Currency.describe('The balance it is paid from; it converts when this isn’t `currency`.'),
  amount: z.number().int().describe('What the payee receives, in minor units of `currency`.'),
  currency: Currency,
  reference: z.string(),
})
export type PaidTo = z.infer<typeof PaidTo>

/** What a payment and a batch both have. */
const PaymentRecord = z.object({
  id: z.string().describe('E.g. "PAY-10482", or "BATCH-2207" for a bulk batch.'),
  entityId: z.string(),
  accountId: z.string().describe('The account it is paid from.'),
  status: PaymentStatus,
  createdBy: Person,
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime,
})

export const SinglePayment = PaymentRecord.extend({
  ...PaidTo.shape,
  kind: z.literal(PAYMENT_KIND.single),
  scheduledFor: IsoDate.optional().describe('Scheduled only: the day it goes.'),
}).describe('One payment to one payee.')
export type SinglePayment = z.infer<typeof SinglePayment>

export const BulkPayment = PaymentRecord.extend({
  kind: z.literal(PAYMENT_KIND.bulk),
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

export const PaymentEventType = z.enum([
  'created',
  'approved',
  'rejected',
  'cancelled',
  'processing',
  'sent',
  'completed',
  'failed',
])
export type PaymentEventType = z.infer<typeof PaymentEventType>
export const PAYMENT_EVENT = PaymentEventType.enum

export const FailureReason = z
  .enum(['beneficiary_account_closed', 'invalid_iban', 'rejected_by_beneficiary_bank'])
  .describe('Why the money never arrived, or came back.')
export type FailureReason = z.infer<typeof FailureReason>
export const FAILURE_REASON = FailureReason.enum

export const PaymentEvent = z
  .object({
    type: PaymentEventType,
    at: IsoDateTime,
    by: Person.optional().describe('Whoever did it; absent for what the bank does.'),
    failure: FailureReason.optional().describe('`failed` only.'),
  })
  .describe('One thing that has happened to a payment.')
export type PaymentEvent = z.infer<typeof PaymentEvent>

export const PaymentHistory = z.array(PaymentEvent).describe('What has happened to it, oldest first.')

export const PurposeCode = z
  .enum(['GDDS'])
  .describe('Why the money is sent, as the destination’s authorities ask. GDDS: goods purchased.')
export type PurposeCode = z.infer<typeof PurposeCode>
export const PURPOSE_CODE = PurposeCode.enum

export const Conversion = z
  .object({
    sold: z.number().int().describe('What left the account for it, in minor units of `fromCurrency`, before the fee.'),
    rate: z.number().positive().describe('How much of `currency` one unit of `fromCurrency` bought, to six decimals.'),
    fee: z.number().int().describe('Taken on top of `sold`, in minor units of `fromCurrency`.'),
  })
  .describe('What a payment cost in the currency it was paid from.')
export type Conversion = z.infer<typeof Conversion>

/** Where a single payment goes, and what converting it cost. */
export const BankDetails = z.object({
  payeeBank: z.string().describe('The bank’s name, e.g. "Northbank plc".'),
  payeeBic: z.string().describe('The bank’s SWIFT/BIC, e.g. "NRTHGB2M".'),
  purposeCode: PurposeCode.optional().describe('Payments to the UAE and China only, which need one.'),
  conversion: Conversion.optional().describe('Once sent, when `fromCurrency` isn’t `currency`.'),
})
export type BankDetails = z.infer<typeof BankDetails>

/** What only a payment opened on its own says. */
const DETAILS = {
  valueDate: IsoDate.describe(
    'The UK day the money moves: the day it is scheduled for, else the day it was sent, else the day it was created.',
  ),
  history: PaymentHistory,
  approvalsNeeded: z
    .union([z.literal(1), z.literal(2)])
    .describe('Two when it is worth more than 10,000.00 GBP; a batch, all its currencies together.'),
  approvers: z
    .array(Person)
    .describe('Who can still approve it; nobody unless it awaits approval. Their limits are never sent.'),
}

const SinglePaymentDetails = SinglePayment.extend({
  ...DETAILS,
  ...BankDetails.shape,
  rail: Rail.describe('How the money travels, by its currency and the payee’s country.'),
})
export type SinglePaymentDetails = z.infer<typeof SinglePaymentDetails>

export const PaymentDetails = z
  .discriminatedUnion('kind', [SinglePaymentDetails, BulkPayment.extend(DETAILS)])
  .describe('A payment or bulk batch with its history and approvals; a single payment, its bank details too.')
export type PaymentDetails = z.infer<typeof PaymentDetails>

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

export const PaymentSortField = z.enum(['updatedAt', 'createdAt', 'amount', 'status', 'id'])
export type PaymentSortField = z.infer<typeof PaymentSortField>

export const PaymentSort = z.templateLiteral([z.enum(['', '-']), PaymentSortField])
export type PaymentSort = z.infer<typeof PaymentSort>

const amountLimit = queryNumber(z.coerce.number().min(0)).optional()

/** Which of an entity's payments to answer with; whatever is left out keeps every one. */
export const PaymentsQuery = PageQuery.extend({
  sort: PaymentSort.default('-updatedAt').describe(
    'A minus sorts from the highest or latest. Amounts compare in whole units, whatever the currency; ties go by id.',
  ),
  q: z.string().optional().describe('Found in the id, payee or reference; a batch also by whoever it pays.'),
  status: PaymentStatus.optional(),
  currency: Currency.optional().describe('What it pays in; a batch, any currency it pays in.'),
  accountId: z.string().optional(),
  from: IsoDate.optional().describe('The first UK day it was created on, included.'),
  to: IsoDate.optional().describe('The last UK day it was created on, included.'),
  min: amountLimit.describe('The least it comes to, included, in whole units of its own currency.'),
  max: amountLimit.describe('The most it comes to, included, in whole units of its own currency.'),
})
export type PaymentsQuery = z.infer<typeof PaymentsQuery>

/** What a caller asks for; the rest takes its default. */
export type PaymentsAsked = Partial<PaymentsQuery>

export const PageOfPayments = pageSchema(Payment)
