import type { AuditEntry } from '@/contract'
import { AUDIT_ACTION_LABEL } from './audit-action'
import { csvOf } from '@/web/lib/csv'

const HEADER = ['When', 'Who', 'Action', 'Application', 'Detail']

/** The entries as CSV, each time in full so it sorts and converts cleanly. */
export const auditCsv = (entries: AuditEntry[]) =>
  csvOf([
    HEADER,
    ...entries.map(({ at, by, action, entityName, detail }) => [
      at,
      by.name,
      AUDIT_ACTION_LABEL[action],
      entityName,
      detail,
    ]),
  ])
