import { z } from 'zod'
import { Account } from './accounts.ts'
import { Payment } from './payments.ts'
import { Trade } from './trades.ts'

export const SampleAccount = Account.pick({ id: true, name: true, balances: true }).describe(
  'An account as the preview shows it: no bank details, real or fake.',
)
export type SampleAccount = z.infer<typeof SampleAccount>

export const SamplePayment = Payment.pick({ id: true, payee: true, status: true, amount: true, currency: true })
export type SamplePayment = z.infer<typeof SamplePayment>

export const SampleTrade = Trade.pick({ id: true, sell: true, buy: true, rate: true, bought: true, status: true })
export type SampleTrade = z.infer<typeof SampleTrade>

export const EntityPreview = z
  .object({ accounts: z.array(SampleAccount), payments: z.array(SamplePayment), trades: z.array(SampleTrade) })
  .describe('Sample data for the banking screens of an entity that isn’t live yet; never its own records.')
export type EntityPreview = z.infer<typeof EntityPreview>
