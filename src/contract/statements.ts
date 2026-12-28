import { z } from 'zod'
import { Transaction } from './accounts.ts'
import { Currency } from './onboarding.ts'

/** A line of the ledger with what it left. Who paid in stays out: it holds their bank details. */
const StatementLine = Transaction.omit({ inbound: true })
  .extend({
    balanceAfter: z.number().int().describe('What the account held in `currency` after it, in minor units.'),
  })
  .describe('One line of a statement.')

export const CurrencyStatement = z
  .object({
    currency: Currency,
    opening: z.number().int().describe('What the account held before the month, in minor units.'),
    lines: z.array(StatementLine).describe('The month’s, the oldest first. Only money that has moved has one.'),
    closing: z.number().int().describe('What the lines left, in minor units.'),
  })
  .describe('One currency’s month.')
export type CurrencyStatement = z.infer<typeof CurrencyStatement>

export const StatementListing = z
  .object({
    month: z.string().describe('In UK time, e.g. "2026-12".'),
    complete: z.boolean().describe('False for this month, which can still change.'),
  })
  .describe('A month an account has a statement for.')
export type StatementListing = z.infer<typeof StatementListing>

export const Statement = StatementListing.extend({
  currencies: z.array(CurrencyStatement).describe('Every currency the account holds, moved that month or not.'),
}).describe('An account’s month.')
export type Statement = z.infer<typeof Statement>
