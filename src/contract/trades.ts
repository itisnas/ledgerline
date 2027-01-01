import { z } from 'zod'
import { Currency } from './onboarding.ts'
import { IsoDateTime } from './shared.ts'

export const TradeStatus = z.enum(['pending', 'settled', 'failed'])
export type TradeStatus = z.infer<typeof TradeStatus>
export const TRADE_STATUS = TradeStatus.enum

export const Trade = z
  .object({
    id: z.string().describe('E.g. "TRD-5521".'),
    entityId: z.string(),
    sell: Currency,
    buy: Currency,
    rate: z.number().positive().describe('How much of `buy` one unit of `sell` bought, the client rate.'),
    bought: z.number().int().describe('In minor units of `buy`.'),
    status: TradeStatus,
    bookedAt: IsoDateTime,
  })
  .describe('A conversion between two currencies at a fixed rate.')
export type Trade = z.infer<typeof Trade>
