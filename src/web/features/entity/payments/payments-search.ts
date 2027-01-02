import { z } from 'zod'
import { Currency, PaymentSort, PaymentStatus, type PaymentsAsked } from '@/contract'
import { TAB_STATUS, type PaymentTab } from '@/domain/banking/payments'
import type { DataTableSort } from '@/web/components/data-table'
import type { TableFrame } from '@/web/components/table-frame'
import { FilterDay } from '../filter-day'

/** Rows to a page (spec: Payments). */
export const PAGE_SIZE = 25

export const FRAME: TableFrame = { rows: PAGE_SIZE, rowHeight: 44 }

export const TABS: PaymentTab[] = ['all', 'awaitingApproval', 'scheduled', 'drafts', 'failed']

export const TAB_LABEL: Record<PaymentTab, string> = {
  all: 'All',
  awaitingApproval: 'Awaiting approval',
  scheduled: 'Scheduled',
  drafts: 'Drafts',
  failed: 'Failed',
}

/** In whole units, to two decimals, as the page shows it. */
const Amount = z.number().min(0).multipleOf(0.01)

/**
 * The page's view, in its address, so every view is linkable. A value the address can't hold, from an old link or a
 * typo, is dropped rather than failing the page.
 */
const Search = z.object({
  /** Left out, all of them. */
  tab: z.enum(TABS).optional().catch(undefined),
  // Coerced: the router reads a hand-typed `?q=10482` as a number.
  q: z.coerce.string().optional().catch(undefined),
  status: PaymentStatus.optional().catch(undefined),
  currency: Currency.optional().catch(undefined),
  /** An account's id. */
  account: z.string().optional().catch(undefined),
  /** The first and last days it was created, both included. */
  from: FilterDay.optional().catch(undefined),
  to: FilterDay.optional().catch(undefined),
  /** The least and most it is for, in whole units of its own currency. */
  min: Amount.optional().catch(undefined),
  max: Amount.optional().catch(undefined),
  /** From 1. */
  page: z.number().int().min(1).optional().catch(undefined),
  /** The payment whose side sheet is open, by its id. */
  payment: z.string().optional().catch(undefined),
})
export type PaymentsSearch = z.infer<typeof Search>

/**
 * All is the page's own address, so it isn't kept there. Every other tab is a status already, so it takes no other. What
 * is dropped is named as undefined: the router would keep the address's own value for one left out.
 */
export const PaymentsSearch = Search.transform((search): PaymentsSearch =>
  !search.tab || search.tab === 'all' ? { ...search, tab: undefined } : { ...search, status: undefined },
)

export const NO_FILTERS: PaymentsSearch = {
  q: undefined,
  status: undefined,
  currency: undefined,
  account: undefined,
  from: undefined,
  to: undefined,
  min: undefined,
  max: undefined,
}

/** How many filters narrow the payments, the search among them: a range is one, whether it has one end or both. */
export const filtersInUse = ({ q, status, currency, account, from, to, min, max }: PaymentsSearch) =>
  [q?.trim(), status, currency, account, from ?? to, (min ?? max) !== undefined].filter(Boolean).length

/** The order the table opens in (canvas Payments). */
export const NEWEST_FIRST: DataTableSort = { column: 'createdAt', descending: true }

/** What the page asks the API for: its tab is a status. The open payment is asked for on its own. */
export function askedFor(
  { tab = 'all', q, status, currency, account, from, to, min, max, page = 1 }: PaymentsSearch,
  sort?: DataTableSort,
): PaymentsAsked {
  return {
    currency,
    from,
    to,
    min,
    max,
    q: q?.trim() || undefined,
    status: TAB_STATUS[tab] ?? status,
    accountId: account,
    page,
    pageSize: PAGE_SIZE,
    sort: sort && PaymentSort.parse(`${sort.descending ? '-' : ''}${sort.column}`),
  }
}
