import { z } from 'zod'
import { AuditAction, type AuditAsked, type Person } from '@/contract'
import { ukDayBefore } from '@/domain/uk-day'
import type { DataTableSort } from '@/web/components/data-table'
import type { TableFrame } from '@/web/components/table-frame'

/** How far back the log looks, in days, or all of it. */
export const AuditWithin = z.enum(['7', '30', 'all'])
export type AuditWithin = z.infer<typeof AuditWithin>

/** The log opens on the last 30 days (canvas CmpAudit). */
export const DEFAULT_WITHIN: AuditWithin = '30'

export const AUDIT_SUBTITLE =
  'Every action in the console, newest first. Append-only: nothing here can be edited or deleted.'

/** The order the log opens in. */
export const NEWEST_FIRST: DataTableSort = { column: 'when', descending: true }

export const PAGE_SIZE = 10

/** Each entry is 36px and its border. */
export const FRAME: TableFrame = { rows: PAGE_SIZE, rowHeight: 37 }

/**
 * The log's view, in its address, so every view is linkable. A value the address can't hold, from an old link or a
 * typo, is dropped rather than failing the page.
 */
export const AuditSearch = z.object({
  q: z.string().optional().catch(undefined),
  action: AuditAction.optional().catch(undefined),
  /** A person's id. */
  who: z.string().optional().catch(undefined),
  within: AuditWithin.optional().catch(undefined),
  /** From 1. */
  page: z.number().int().min(1).optional().catch(undefined),
})
export type AuditSearch = z.infer<typeof AuditSearch>

/** The search without someone who isn't in the log, e.g. a name from an old link; kept until the log's people are here. */
export const withKnownPerson = (search: AuditSearch, people: Person[]): AuditSearch =>
  people.length && !people.some(({ id }) => id === search.who) ? { ...search, who: undefined } : search

/** The first UK day the log looks back to; none for all of it. */
const firstDay = (within: AuditWithin) => (within === 'all' ? undefined : ukDayBefore(new Date(), Number(within)))

/** What the page asks the API for. */
export const askedFor = (
  { q, action, who, within = DEFAULT_WITHIN, page = 1 }: AuditSearch,
  sort?: DataTableSort,
): AuditAsked => ({
  q: q?.trim() || undefined,
  action,
  by: who,
  from: firstDay(within),
  page,
  pageSize: PAGE_SIZE,
  sort: sort && (sort.descending ? '-at' : 'at'),
})
