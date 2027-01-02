import { z } from 'zod'
import { Account } from './accounts.ts'
import { Payee } from './payees.ts'
import { SinglePayment } from './payments.ts'
import { Trade } from './trades.ts'
import { Transaction } from './transactions.ts'

export const SampleAccount = Account.pick({ id: true, name: true, balances: true }).describe(
  'An account as the preview shows it: no bank details, real or fake.',
)
export type SampleAccount = z.infer<typeof SampleAccount>

export const SamplePayment = SinglePayment.pick({
  id: true,
  kind: true,
  payee: true,
  city: true,
  country: true,
  fromCurrency: true,
  amount: true,
  currency: true,
  reference: true,
  status: true,
})
  .extend({ account: z.string().describe('The sample account’s name.') })
  .describe('A payment as the preview shows it: no date, and no payee’s bank details.')
export type SamplePayment = z.infer<typeof SamplePayment>

export const SamplePayee = Payee.pick({ id: true, name: true, country: true, currency: true }).describe(
  'A payee as the preview shows it: no bank details, and nothing paid.',
)
export type SamplePayee = z.infer<typeof SamplePayee>

export const SampleTrade = Trade.pick({ id: true, sell: true, buy: true, rate: true, bought: true, status: true })
export type SampleTrade = z.infer<typeof SampleTrade>

export const SampleTransaction = Transaction.pick({
  id: true,
  description: true,
  type: true,
  reference: true,
  amount: true,
  currency: true,
})
  .extend({ account: z.string().describe('The sample account’s name.') })
  .describe('A ledger line as the preview shows it: no date, and no payer’s bank details.')
export type SampleTransaction = z.infer<typeof SampleTransaction>

export const EntityPreview = z
  .object({
    accounts: z.array(SampleAccount),
    payments: z.array(SamplePayment),
    payees: z.array(SamplePayee),
    trades: z.array(SampleTrade),
    transactions: z.array(SampleTransaction),
  })
  .describe('Sample data for the banking screens of an entity that isn’t live yet; never its own records.')
export type EntityPreview = z.infer<typeof EntityPreview>
