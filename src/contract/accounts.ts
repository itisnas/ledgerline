import { z } from 'zod'
import { EntityStatus } from './entities.ts'
import { Currency } from './onboarding.ts'

export const Balance = z
  .object({ currency: Currency, amount: z.number().int().describe('In minor units.') })
  .describe('What an account holds in one currency.')
export type Balance = z.infer<typeof Balance>

export const Account = z
  .object({
    id: z.string(),
    entityId: z.string(),
    name: z.string().describe('E.g. "Operating".'),
    iban: z.string().describe('Grouped in fours, e.g. "GB82 LDGR 4012 3456 7911 08".'),
    currency: Currency.describe('The currency it opened in; others appear as they arrive.'),
    balances: z.array(Balance).min(1).describe('One per currency it holds, the one it opened in first.'),
  })
  .describe('A bank account a live entity holds money in.')
export type Account = z.infer<typeof Account>

export const SubAccount = z
  .object({
    id: z.string(),
    name: z.string(),
    status: EntityStatus,
    purpose: z.string().optional(),
    iban: z.string().describe('Its first account’s.'),
    accounts: z.number().int().describe('How many accounts it holds.'),
    balances: z.array(Balance).describe('Every balance across its accounts, for the parent’s balance estimate.'),
  })
  .describe('A child entity, as its parent’s dashboard lists it.')
export type SubAccount = z.infer<typeof SubAccount>
