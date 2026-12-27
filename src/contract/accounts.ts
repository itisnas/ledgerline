import { z } from 'zod'
import { EntityStatus } from './entities.ts'
import { Currency } from './onboarding.ts'
import { IsoDateTime } from './shared.ts'

export const Balance = z
  .object({
    currency: Currency,
    amount: z.number().int().describe('Available, in minor units.'),
    pending: z
      .number()
      .int()
      .nonnegative()
      .optional()
      .describe('Payments approved but not yet sent, in minor units; absent when there are none.'),
  })
  .describe('What an account holds in one currency.')
export type Balance = z.infer<typeof Balance>

export const Account = z
  .object({
    id: z.string(),
    entityId: z.string(),
    name: z.string().describe('E.g. "Operating".'),
    iban: z.string().describe('Grouped in fours, e.g. "GB82 LDGR 4012 3456 7911 08".'),
    beneficiary: z.string().describe('The name payers send to, as the bank holds it, e.g. "ACME CORP LTD".'),
    currency: Currency.describe('The currency it opened in; others appear as they arrive.'),
    balances: z.array(Balance).min(1).describe('One per currency it holds, the one it opened in first.'),
  })
  .describe('A bank account a live entity holds money in.')
export type Account = z.infer<typeof Account>

export const AccountListing = Account.extend({
  transactions: z.number().int().describe('How many lines its ledger has, so they can be drawn before they arrive.'),
}).describe('An account as its entity lists it, its ledger counted.')
export type AccountListing = z.infer<typeof AccountListing>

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

export const AccountPurpose = z
  .enum(
    ['Paying suppliers', 'Paying staff salaries', 'Holding client money', 'Treasury and reserves', 'Something else'],
    { error: 'Choose what it’s for' },
  )
  .describe('What a requested account is for (canvas Accounts: “What it’s for”).')
export type AccountPurpose = z.infer<typeof AccountPurpose>

export const RequestVirtualIban = z
  .object({
    name: z.string().trim().min(1, 'Enter a name for the account').max(40, 'Keep the name to 40 characters'),
    purpose: AccountPurpose,
    currency: Currency.describe('The currency it opens in; it can hold any of them.'),
  })
  .describe('A new account with its own IBAN, as an Administrator asks for it.')
export type RequestVirtualIban = z.infer<typeof RequestVirtualIban>

/** What the server adds to anything an entity asks compliance for. */
const RequestRecord = z.object({
  id: z.string(),
  entityId: z.string().describe('The entity that asked; a sub-account’s parent.'),
  status: z.enum(['Pending', 'Active', 'Rejected']).describe('Compliance decides (spec: lifecycles).'),
  requestedBy: z.string().describe('The requester’s name.'),
  requestedAt: IsoDateTime,
  rejectionReason: z.string().optional().describe('Rejected only: compliance’s words to the client.'),
})

export const VirtualIbanRequest = RequestVirtualIban.extend(RequestRecord.shape).describe(
  'A virtual IBAN request and where compliance has got to with it.',
)
export type VirtualIbanRequest = z.infer<typeof VirtualIbanRequest>

export const SubAccountPurpose = z
  .enum(['Client funds', 'Subsidiary', 'Payroll', 'Treasury', 'Other'], { error: 'Choose what it’s for' })
  .describe('What a requested sub-account holds money for (canvas GlobalDash).')
export type SubAccountPurpose = z.infer<typeof SubAccountPurpose>

export const RequestSubAccount = z
  .object({
    name: z.string().trim().min(1, 'Enter a name for the sub-account').max(40, 'Keep the name to 40 characters'),
    purpose: SubAccountPurpose,
    currency: Currency.describe('The currency its first account opens in.'),
  })
  .describe('A child entity under a live one, as its Administrator asks for it.')
export type RequestSubAccount = z.infer<typeof RequestSubAccount>

export const SubAccountRequest = RequestSubAccount.extend(RequestRecord.shape).describe(
  'A sub-account request and where compliance has got to with it.',
)
export type SubAccountRequest = z.infer<typeof SubAccountRequest>

export const TransactionType = z
  .enum(['Payment out', 'Payment in', 'FX sell', 'FX buy', 'Internal transfer', 'Fee'])
  .describe('What moved the money (spec: glossary).')
export type TransactionType = z.infer<typeof TransactionType>

export const InboundDetails = z
  .object({
    payer: z.string(),
    payerIban: z.string().describe('Grouped in fours, e.g. "DE89 3704 0044 0532 0130 00".'),
    payerBank: z.string().describe('With where it is, e.g. "Hanse Handelsbank · Hamburg, Germany".'),
    rail: z.enum(['Faster Payments', 'SEPA Credit Transfer', 'SWIFT']).describe('How the money travelled.'),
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
    inbound: InboundDetails.optional().describe('On every Payment in, and nothing else.'),
  })
  .describe('One line of the ledger, from a movement of money.')
export type Transaction = z.infer<typeof Transaction>

export const REFERENCE_MAX = 140

const AN_AMOUNT = 'Enter an amount, like 25,000.00'

export const InternalTransfer = z
  .object({
    fromAccountId: z.string().min(1, 'Choose an account to transfer from'),
    toAccountId: z.string().min(1, 'Choose an account to transfer to'),
    currency: Currency.describe('What is sent and what arrives; a transfer converts nothing.'),
    amount: z.number(AN_AMOUNT).int(AN_AMOUNT).positive(AN_AMOUNT).describe('In minor units of `currency`.'),
    reference: z
      .string()
      .trim()
      .min(1, 'Enter a reference')
      .max(REFERENCE_MAX, `Keep the reference to ${REFERENCE_MAX} characters`)
      .describe('Seen only by the entity’s own team.'),
  })
  .describe('Money moved between an entity’s own accounts, or between a parent’s and its sub-account’s.')
export type InternalTransfer = z.infer<typeof InternalTransfer>
