import { z } from 'zod'

/** The account page's two sets of details. */
export const DetailsTab = z.enum(['local', 'international'])
export type DetailsTab = z.infer<typeof DetailsTab>

/** The tab the details open on. */
export const DEFAULT_DETAILS: DetailsTab = 'international'
