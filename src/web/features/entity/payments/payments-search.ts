import { z } from 'zod'
import type { PaymentTab } from '@/domain/banking/payments'

/** Rows to a page (spec: Payments). */
export const PAGE_SIZE = 25

export const TABS: PaymentTab[] = ['all', 'awaitingApproval', 'scheduled', 'drafts', 'failed']

/**
 * The page's view, in its address, so every view is linkable. A value the address can't hold, from an old link or a
 * typo, is dropped rather than failing the page.
 */
export const PaymentsSearch = z.object({
  /** Left out, all of them. */
  tab: z.enum(TABS).optional().catch(undefined),
  /** From 1. */
  page: z.number().int().min(1).optional().catch(undefined),
})
export type PaymentsSearch = z.infer<typeof PaymentsSearch>
