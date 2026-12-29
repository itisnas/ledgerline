import type { AuditEntry, Person } from '@/contract'
import type { AuditEvent } from '@/domain/compliance/audit'
import { personOf } from '@/domain/names'
import { read, write } from './db'

/** What happened to an application, or to an entity's request, which has no `id` here, and who did it when. */
type AuditTarget = { application: { id: string | undefined; entityName: string }; by: Person; at: string }

/** Appends to the log; nothing changes or removes an entry once it is there. */
export function recordAudit({ application, by, at }: AuditTarget, events: AuditEvent[]) {
  write((db) => {
    db.audit.push(
      ...events.map((event) => ({
        id: crypto.randomUUID(),
        at,
        by: personOf(by),
        applicationId: application.id,
        entityName: application.entityName,
        ...event,
      })),
    )
  })
}

/** Newest first; entries made together keep the order they happened in, the last on top. */
const newestFirst = (entries: readonly AuditEntry[]) => [...entries].reverse().sort((a, b) => b.at.localeCompare(a.at))

export const allAudit = () => newestFirst(read().audit)

export const auditOf = (applicationId: string) =>
  newestFirst(read().audit.filter((entry) => entry.applicationId === applicationId))
