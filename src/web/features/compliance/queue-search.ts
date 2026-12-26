import { z } from 'zod'
import { Country, EntityKind, RiskRating, type QueueItem } from '@/contract'
import { inTab, withinDays, type QueueTab } from '@/domain/compliance/queue'
import { includesText } from '@/domain/includes-text'

export const TABS: QueueTab[] = ['unassigned', 'mine', 'review', 'client', 'decided']

/** The tab a queue opens on: every case in review. */
const DEFAULT_TAB: QueueTab = 'review'

/** "Unassigned" in the Assignee filter: the cases nobody has claimed. */
export const NOBODY = 'Unassigned'

/**
 * The queue's view, in its address (spec: filters and tabs live in search params, so every view is linkable).
 * A value the address can't hold, from an old link or a typo, is dropped rather than failing the page.
 */
/** The Submitted filter's windows, in days. */
export const SubmittedWithin = z.enum(['7', '30'])
export type SubmittedWithin = z.infer<typeof SubmittedWithin>

export const QueueSearch = z.object({
  tab: z.enum(TABS).optional().catch(undefined),
  q: z.string().optional().catch(undefined),
  type: z.array(EntityKind).optional().catch(undefined),
  country: z.array(Country).optional().catch(undefined),
  risk: z.array(RiskRating).optional().catch(undefined),
  assignee: z.array(z.string()).optional().catch(undefined),
  submitted: SubmittedWithin.optional().catch(undefined),
})
export type QueueSearch = z.infer<typeof QueueSearch>

export type ListFilter = 'type' | 'country' | 'risk' | 'assignee'

const matchesText = (item: QueueItem, q: string | undefined) =>
  !q || includesText(`${item.entityName} ${item.reference}`, q.trim())

const allows = (chosen: string[] | undefined, value: string | undefined) =>
  !chosen?.length || chosen.includes(value ?? '')

const submittedWithin = (item: QueueItem, days: SubmittedWithin | undefined, now: Date) =>
  !days || withinDays(item.submittedAt, Number(days), now)

/** Whether the case passes the search and every filter; the tab is apart. */
export function matchesSearch(item: QueueItem, search: QueueSearch, now = new Date()) {
  return (
    matchesText(item, search.q) &&
    allows(search.type, item.kind) &&
    allows(search.country, item.country) &&
    allows(search.risk, item.risk) &&
    allows(search.assignee, item.reviewer ?? NOBODY) &&
    submittedWithin(item, search.submitted, now)
  )
}

/** The tab to show: the one asked for, or, for a search from the overview, the first that holds a match. */
export function shownTab(items: QueueItem[], search: QueueSearch, reviewer: string): QueueTab {
  if (search.tab) return search.tab
  if (!search.q) return DEFAULT_TAB

  const matches = items.filter((item) => matchesSearch(item, search))

  return TABS.find((tab) => matches.some((item) => inTab(tab, item, reviewer))) ?? DEFAULT_TAB
}
