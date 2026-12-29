import { describe, expect, it } from 'vitest'
import type { AuditEntry } from '@/contract'
import { matchingEntries, peopleIn, type AuditFilter } from './audit-log'
import { NADIA, OWEN } from '@/test/people'

const entry = (id: string, changes: Partial<AuditEntry>): AuditEntry => ({
  id,
  at: '2026-12-10T12:00:00Z',
  by: NADIA,
  action: 'Claimed',
  entityName: 'Kappa Capital',
  detail: 'Took the case',
  summary: 'Claimed the case',
  ...changes,
})

const LOG = [
  entry('flag', { action: 'Field flagged', by: OWEN, detail: 'Company details · Legal name' }),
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
    ['a person', { by: OWEN.id }, ['flag']],
    ['a person’s name, which is no one’s id', { by: OWEN.name }, []],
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
  it('are each listed once, by name, two who share one apart', () => {
    // Arrange
    const namesake = { id: 'u-namesake', name: OWEN.name }

    // Act
    const people = peopleIn([...LOG, entry('client', { by: namesake })])

    // Assert
    expect(people).toEqual([NADIA, namesake, OWEN])
  })

  it('go by the name in their newest entry', () => {
    // Arrange
    const renamed = { ...OWEN, name: 'Owen Price-Hall' }

    // Act
    const people = peopleIn([entry('newest', { by: renamed }), ...LOG])

    // Assert
    expect(people).toEqual([NADIA, renamed])
  })
})
