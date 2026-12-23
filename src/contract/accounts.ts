import { z } from 'zod'
import { Currency } from './onboarding.ts'

export const Account = z
  .object({
    id: z.string(),
    entityId: z.string(),
    name: z.string().describe('E.g. "Operating".'),
    iban: z.string().describe('Grouped in fours, e.g. "GB82 LDGR 4012 3456 7911 08".'),
    currency: Currency.describe('The currency it opened in; others appear as they arrive.'),
    balance: z.number().int().describe('In minor units.'),
  })
  .describe('A bank account a live entity holds money in.')
export type Account = z.infer<typeof Account>
