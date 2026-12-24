import { z } from 'zod'
import { Currency } from './onboarding.ts'
import { IsoDateTime } from './shared.ts'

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

export const PaymentKind = z
  .enum(['Single', 'Bulk'])
  .describe('A bulk batch is one row however many payments it holds.')
export type PaymentKind = z.infer<typeof PaymentKind>

export const Payment = z
  .object({
    id: z.string().describe('E.g. "PAY-10482", or "BATCH-2207" for a bulk batch.'),
    entityId: z.string(),
    kind: PaymentKind,
    payee: z.string().describe('Who it pays; a bulk batch’s own name.'),
    status: PaymentStatus,
    amount: z.number().int().describe('In minor units of `currency`.'),
    currency: Currency,
    updatedAt: IsoDateTime,
  })
  .describe('Money an entity sends.')
export type Payment = z.infer<typeof Payment>
