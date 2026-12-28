import { describe, expect, it } from 'vitest'
import type { AuditEntry } from '@/contract'
import { matchingEntries, peopleIn, type AuditFilter } from './audit-log'

const entry = (id: string, changes: Partial<AuditEntry>): AuditEntry => ({
  id,
  at: '2026-12-10T12:00:00Z',
  by: 'Nadia Karim',
  action: 'Claimed',
  entityName: 'Kappa Capital',
  detail: 'Took the case',
  summary: 'Claimed the case',
  ...changes,
})

const LOG = [
  entry('flag', { action: 'Field flagged', by: 'Owen Price', detail: 'Company details · Legal name' }),
  entry('claim', {}),
  // Half past midnight on 2 June in the UK, still 1 June in UTC.
  entry('summer', { at: '2026-06-01T23:30:00Z', entityName: 'Lambda Pay' }),
]

describe('narrowing the audit log', () => {
  it.each<[string, AuditFilter, string[]]>([
    ['nothing, which keeps every entry', {}, ['flag', 'claim', 'summer']],
    ['the application’s name', { q: ' lambda ' }, ['summer']],
    ['words of the detail', { q: 'legal NAME' }, ['flag']],
    ['an action', { action: 'Claimed' }, ['claim', 'summer']],
    ['a person', { by: 'Owen Price' }, ['flag']],
    ['part of a person’s name, which is nobody', { by: 'Owen' }, []],
    ['a first UK day, included', { from: '2026-06-02', to: '2026-06-30' }, ['summer']],
    ['a last UK day, included', { to: '2026-06-02' }, ['summer']],
    ['a last UK day before it', { to: '2026-06-01' }, []],
    ['several at once', { action: 'Claimed', q: 'kappa' }, ['claim']],
  ])('by %s', (_, filter, expected) => {
    // Act
    const found = matchingEntries(LOG, filter)

    // Assert
    expect(found.map(({ id }) => id)).toEqual(expected)
  })
})

describe('the people in the log', () => {
  it('are each named once, by name', () => {
    // Act
    const people = peopleIn([...LOG, entry('client', { by: 'Andrew Mensah' })])

    // Assert
    expect(people).toEqual([{ name: 'Andrew Mensah' }, { name: 'Nadia Karim' }, { name: 'Owen Price' }])
  })
})
