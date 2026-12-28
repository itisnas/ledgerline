import { z } from 'zod'
import { Currency, TransactionType } from '@/contract'
import { FilterDay } from '../filter-day'

/** The board's page: sixteen lines. */
export const PAGE_SIZE = 16

/**
 * The ledger's view, in its address, so every view is linkable. A value the address can't hold, from an old link or a
 * typo, is dropped rather than failing the page.
 */
export const LedgerSearch = z.object({
  // Coerced: the router reads a hand-typed `?q=5521` as a number.
  q: z.coerce.string().optional().catch(undefined),
  /** An account's id. */
  account: z.string().optional().catch(undefined),
  currency: Currency.optional().catch(undefined),
  type: TransactionType.optional().catch(undefined),
  /** The first and last days, both included. */
  from: FilterDay.optional().catch(undefined),
  to: FilterDay.optional().catch(undefined),
  /** From 1. */
  page: z.number().int().min(1).optional().catch(undefined),
  /** The line whose side sheet is open, by its id. */
  line: z.string().optional().catch(undefined),
})
export type LedgerSearch = z.infer<typeof LedgerSearch>

export const NO_FILTERS: LedgerSearch = {
  q: undefined,
  account: undefined,
  currency: undefined,
  type: undefined,
  from: undefined,
  to: undefined,
}

/** Whether anything narrows the ledger. */
export const isFiltered = ({ q, account, currency, type, from, to }: LedgerSearch) =>
  Boolean(q || account || currency || type || from || to)
