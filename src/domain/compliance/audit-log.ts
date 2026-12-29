import type { AuditEntry, AuditQuery, Person } from '@/contract'
import { includesText } from '@/domain/includes-text'
import { ukDay } from '@/domain/uk-day'

/** What the log is narrowed to; whatever is left out keeps every entry. */
export type AuditFilter = Omit<AuditQuery, 'page' | 'pageSize' | 'sort'>

function matches(entry: AuditEntry, { q = '', action, by, from, to }: AuditFilter) {
  const day = ukDay(new Date(entry.at))

  return (
    includesText(`${entry.entityName} ${entry.detail}`, q.trim()) &&
    (!action || entry.action === action) &&
    (!by || entry.by.id === by) &&
    (!from || day >= from) &&
    (!to || day <= to)
  )
}

/** The entries that pass the search and every filter, in the log's order. */
export const matchingEntries = (entries: AuditEntry[], filter: AuditFilter) =>
  entries.filter((entry) => matches(entry, filter))

/** Everyone who did something in the log, once each, by the name they last went by there. */
export const peopleIn = (newestFirst: AuditEntry[]): Person[] =>
  [...new Map(newestFirst.toReversed().map(({ by }) => [by.id, by])).values()].toSorted((a, b) =>
    a.name.localeCompare(b.name),
  )
