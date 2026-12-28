import type { AuditEntry, AuditPerson, AuditQuery } from '@/contract'
import { includesText } from '@/domain/includes-text'
import { ukDay } from '@/domain/uk-day'

/** What the log is narrowed to; whatever is left out keeps every entry. */
export type AuditFilter = Omit<AuditQuery, 'page' | 'pageSize' | 'sort'>

function matches(entry: AuditEntry, { q = '', action, by, from, to }: AuditFilter) {
  const day = ukDay(new Date(entry.at))

  return (
    includesText(`${entry.entityName} ${entry.detail}`, q.trim()) &&
    (!action || entry.action === action) &&
    (!by || entry.by === by) &&
    (!from || day >= from) &&
    (!to || day <= to)
  )
}

/** The entries that pass the search and every filter, in the log's order. */
export const matchingEntries = (entries: AuditEntry[], filter: AuditFilter) =>
  entries.filter((entry) => matches(entry, filter))

/** Everyone who did something in the log, by name. */
export const peopleIn = (entries: AuditEntry[]): AuditPerson[] =>
  [...new Set(entries.map(({ by }) => by))].toSorted().map((name) => ({ name }))
