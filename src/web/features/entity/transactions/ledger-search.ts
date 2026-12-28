import { z } from 'zod'
import { Currency, TransactionType, type TransactionsAsked } from '@/contract'
import type { TableFrame } from '@/web/components/table-frame'
import { FilterDay } from '../filter-day'

/** The board's page: sixteen lines. */
export const PAGE_SIZE = 16

/** Each line is 40px and its border. */
export const FRAME: TableFrame = { rows: PAGE_SIZE, rowHeight: 41 }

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

/** Whether what is asked for leaves any line out, other than by its page. */
export const isNarrowed = ({ q, accountId, currency, type, from, to }: TransactionsAsked) =>
  Boolean(q || accountId || currency || type || from || to)

/** What the page asks the API for. */
export const askedFor = ({ q, account, currency, type, from, to, page = 1 }: LedgerSearch): TransactionsAsked => ({
  q: q?.trim() || undefined,
  accountId: account,
  currency,
  type,
  from,
  to,
  page,
  pageSize: PAGE_SIZE,
})

/** Whether anything narrows the ledger. */
export const isFiltered = (search: LedgerSearch) => isNarrowed(askedFor(search))
