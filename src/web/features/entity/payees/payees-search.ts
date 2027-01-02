import { z } from 'zod'
import type { PayeesAsked } from '@/contract'
import type { TableFrame } from '@/web/components/table-frame'

/** Rows to a page, as on Payments. */
const PAGE_SIZE = 25

/** Each row is 36px and its border. */
export const FRAME: TableFrame = { rows: PAGE_SIZE, rowHeight: 37 }

/** The page's view, in its address. A value the address can't hold, from an old link or a typo, is dropped. */
export const PayeesSearch = z.object({
  /** From 1. */
  page: z.number().int().min(1).optional().catch(undefined),
})
export type PayeesSearch = z.infer<typeof PayeesSearch>

/** What the page asks the API for. */
export const askedFor = ({ page = 1 }: PayeesSearch): PayeesAsked => ({ page, pageSize: PAGE_SIZE })
