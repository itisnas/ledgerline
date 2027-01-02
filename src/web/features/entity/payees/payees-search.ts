import { z } from 'zod'
import { CountryCode, Currency, type PayeesAsked } from '@/contract'
import type { TableFrame } from '@/web/components/table-frame'

/** Rows to a page, as on Payments. */
const PAGE_SIZE = 25

/** Each row is 36px and its border. */
export const FRAME: TableFrame = { rows: PAGE_SIZE, rowHeight: 37 }

/** The page's view, in its address. A value the address can't hold, from an old link or a typo, is dropped. */
export const PayeesSearch = z.object({
  // Coerced: the router reads a hand-typed `?q=24` as a number.
  q: z.coerce.string().optional().catch(undefined),
  country: CountryCode.optional().catch(undefined),
  currency: Currency.optional().catch(undefined),
  /** From 1. */
  page: z.number().int().min(1).optional().catch(undefined),
})
export type PayeesSearch = z.infer<typeof PayeesSearch>

export const NO_FILTERS: PayeesSearch = { q: undefined, country: undefined, currency: undefined }

/** What the page asks the API for. */
export const askedFor = ({ q, country, currency, page = 1 }: PayeesSearch): PayeesAsked => ({
  q: q?.trim() || undefined,
  country,
  currency,
  page,
  pageSize: PAGE_SIZE,
})

/** Whether anything narrows the payees. */
export function isFiltered(search: PayeesSearch) {
  const { q, country, currency } = askedFor(search)

  return Boolean(q || country || currency)
}
