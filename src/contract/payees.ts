import { z } from 'zod'
import { Currency } from './onboarding.ts'
import { PaymentStatus } from './payments.ts'
import { CountryCode, IsoDateTime, PageQuery, pageSchema } from './shared.ts'

export const PayeeType = z.enum(['business', 'individual'])
export type PayeeType = z.infer<typeof PayeeType>
export const PAYEE_TYPE = PayeeType.enum

export const OpenPayment = z
  .object({
    id: z.string().describe('The payment’s, or its batch’s when it is in one.'),
    status: PaymentStatus,
    amount: z.number().int().describe('What the payee receives, in minor units of `currency`.'),
    currency: Currency,
  })
  .describe('A payment that is awaiting approval, approved, scheduled or processing.')
export type OpenPayment = z.infer<typeof OpenPayment>

export const Payee = z
  .object({
    id: z.string(),
    name: z.string(),
    type: PayeeType,
    country: CountryCode,
    currency: Currency,
    account: z
      .string()
      .describe(
        'Masked, e.g. "20-45-77 ••••9876": the sort code or the IBAN’s first four characters, then the last four.',
      ),
    lastPaidAt: IsoDateTime.optional().describe('When money was last sent to it; absent until some has been.'),
    payments: z.number().int().describe('How many payments name it, whatever their status, those in a batch included.'),
    openPayments: z.array(OpenPayment).describe('What still has to reach it, or be stopped.'),
  })
  .describe('A saved recipient of an entity’s.')
export type Payee = z.infer<typeof Payee>

/** Which of an entity's payees to answer with; whatever is left out keeps every one. */
export const PayeesQuery = PageQuery.extend({
  q: z.string().optional().describe('Found in the name.'),
  country: CountryCode.optional(),
  currency: Currency.optional(),
})
export type PayeesQuery = z.infer<typeof PayeesQuery>

/** What a caller asks for; the rest takes its default. */
export type PayeesAsked = Partial<PayeesQuery>

export const PageOfPayees = pageSchema(Payee)

export const PayeeSummary = z
  .object({
    total: z.number().int(),
    countries: z.array(CountryCode).describe('Each country they are in, once.'),
    currencies: z.array(Currency).describe('Each currency they are paid in, once.'),
  })
  .describe('What the Payees page’s caption and filters say.')
export type PayeeSummary = z.infer<typeof PayeeSummary>
