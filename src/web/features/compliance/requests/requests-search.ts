import { z } from 'zod'

export const RequestsTab = z.enum(['sub-accounts', 'virtual-ibans'])
export type RequestsTab = z.infer<typeof RequestsTab>

/** The page's tab, in its address, so either is linkable. One it doesn't have, from a typo, is dropped. */
export const RequestsSearch = z.object({ tab: RequestsTab.optional().catch(undefined) })
export type RequestsSearch = z.infer<typeof RequestsSearch>
