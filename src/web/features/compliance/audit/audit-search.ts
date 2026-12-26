import { z } from 'zod'
import { AuditAction, type AuditEntry } from '@/contract'
import { withinDays } from '@/domain/compliance/queue'
import { includesText } from '@/domain/includes-text'

/** How far back the log looks, in days, or all of it. */
export const AuditWithin = z.enum(['7', '30', 'all'])
export type AuditWithin = z.infer<typeof AuditWithin>

/** The log opens on the last 30 days (canvas CmpAudit). */
export const DEFAULT_WITHIN: AuditWithin = '30'

export const PAGE_SIZE = 10

/**
 * The log's view, in its address, so every view is linkable. A value the address can't hold, from an old link or a
 * typo, is dropped rather than failing the page.
 */
export const AuditSearch = z.object({
  q: z.string().optional().catch(undefined),
  action: AuditAction.optional().catch(undefined),
  who: z.string().optional().catch(undefined),
  within: AuditWithin.optional().catch(undefined),
  /** From 1. */
  page: z.number().int().min(1).optional().catch(undefined),
})
export type AuditSearch = z.infer<typeof AuditSearch>

const matchesText = (entry: AuditEntry, q: string | undefined) =>
  !q || includesText(`${entry.entityName} ${entry.detail}`, q.trim())

function isWithin(entry: AuditEntry, within: AuditWithin, now: Date) {
  if (within === 'all') return true

  return withinDays(entry.at, Number(within), now)
}

function matchesAudit(entry: AuditEntry, search: AuditSearch, now = new Date()) {
  return (
    matchesText(entry, search.q) &&
    (!search.action || entry.action === search.action) &&
    (!search.who || entry.by === search.who) &&
    isWithin(entry, search.within ?? DEFAULT_WITHIN, now)
  )
}

/** The entries that pass the search and every filter, newest first as the log holds them. */
export const shownOf = (entries: AuditEntry[], search: AuditSearch) =>
  entries.filter((entry) => matchesAudit(entry, search))

/** The page to show: an old link's page past the end, or one a narrower filter left behind, shows the last. */
export const pageOf = (search: AuditSearch, shown: number) =>
  Math.min(search.page ?? 1, Math.max(1, Math.ceil(shown / PAGE_SIZE)))
