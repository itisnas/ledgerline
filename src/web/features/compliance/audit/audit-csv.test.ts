import { describe, expect, it } from 'vitest'
import type { AuditEntry } from '@/contract'
import { auditCsv } from './audit-csv'

const ENTRY: AuditEntry = {
  id: 'a1',
  at: '2026-12-11T14:02:00Z',
  by: { id: 'u-owen', name: 'Owen Price' },
  action: 'Hit resolved',
  applicationId: 'rho',
  entityName: 'Rho Analytics',
  detail: 'Adverse media · false positive · “Different company, same name.”',
  summary: 'Resolved the Adverse media hit as a false positive',
}

describe('the audit log as CSV', () => {
  it('has a header row, then one row per entry with its time in full', () => {
    // Act
    const csv = auditCsv([ENTRY])

    // Assert
    expect(csv.split('\r\n')).toEqual([
      'When,Who,Action,Application,Detail',
      '2026-12-11T14:02:00Z,Owen Price,Hit resolved,Rho Analytics,"Adverse media · false positive · “Different company, same name.”"',
    ])
  })

  it('quotes a value with a quote mark in it, doubling the mark', () => {
    // Act
    const csv = auditCsv([{ ...ENTRY, detail: 'Said "no"' }])

    // Assert
    expect(csv.split('\r\n')[1]).toMatch(/,"Said ""no"""$/)
  })
})
