import { describe, expect, it } from 'vitest'
import type { Entity, EntityStatus, Role } from '@/contract'
import {
  APPROVE_PAYMENTS,
  BOOK_TRADES,
  EXPORT,
  MAKE_PAYMENTS,
  MANAGE_PAYEES,
  MANAGE_USERS,
  REQUEST_IBANS,
  REQUEST_SUB_ACCOUNTS,
  VIEW_BANKING,
  access,
  type Permission,
} from './access'

const entityAs = (role: Role, status: EntityStatus = 'active'): Entity => ({
  id: 'ent_test0001',
  name: 'Test Ltd',
  type: 'company',
  status,
  role,
  updatedAt: '2026-12-01T09:00:00Z',
})

const ROLES: Role[] = ['administrator', 'approver', 'reviewer', 'viewer']

/** Who may, as the spec's roles and permissions table reads: Administrator, Approver, Reviewer, Viewer. */
const TABLE: [Permission, boolean[]][] = [
  [VIEW_BANKING, [true, true, true, true]],
  [MAKE_PAYMENTS, [true, true, true, false]],
  [MANAGE_PAYEES, [true, true, true, false]],
  [APPROVE_PAYMENTS, [true, true, false, false]],
  [BOOK_TRADES, [true, true, false, false]],
  [EXPORT, [true, true, true, true]],
  [MANAGE_USERS, [true, false, false, false]],
  [REQUEST_SUB_ACCOUNTS, [true, false, false, false]],
  [REQUEST_IBANS, [true, false, false, false]],
]

describe('access', () => {
  it.each(TABLE)('%s follows the spec’s permissions table', (permission, allowed) => {
    // Act
    const answers = ROLES.map((role) => access(entityAs(role), permission).kind)

    // Assert
    expect(answers).toEqual(allowed.map((yes) => (yes ? 'allowed' : 'disabled')))
  })

  it('says what a role can’t request', () => {
    // Act
    const answer = access(entityAs('approver'), REQUEST_IBANS)

    // Assert
    expect(answer).toEqual({
      kind: 'disabled',
      code: 'role_not_allowed',
      reason: 'Your role (Approver) can’t request virtual IBANs.',
    })
  })

  it('says why, in the one line a disabled action shows', () => {
    // Act
    const answer = access(entityAs('viewer'), MAKE_PAYMENTS)

    // Assert
    expect(answer).toEqual({
      kind: 'disabled',
      code: 'role_not_allowed',
      reason: 'Your role (Viewer) can’t make payments.',
    })
  })

  it('hides everything on an inactive entity, whatever the role', () => {
    // Act
    const answer = access(entityAs('administrator', 'inactive'), MAKE_PAYMENTS)

    // Assert
    expect(answer).toEqual({ kind: 'hidden', code: 'entity_inactive', reason: 'This entity is no longer active.' })
  })

  it.each<EntityStatus>(['draft', 'submitted', 'in_review', 'more_information_needed'])(
    'keeps every action in view but disabled while an application is %s (spec: preview mode)',
    (status) => {
      // Act
      const answers = ([MAKE_PAYMENTS, REQUEST_IBANS, EXPORT] satisfies Permission[]).map((permission) =>
        access(entityAs('administrator', status), permission),
      )

      // Assert
      const untilLive = { kind: 'disabled', code: 'entity_not_live', reason: 'Available once Test Ltd is live' }
      expect(answers).toEqual([untilLive, untilLive, untilLive])
    },
  )

  it('hides every change on a rejected application, which has no preview', () => {
    // Act
    const answer = access(entityAs('administrator', 'rejected'), REQUEST_IBANS)

    // Assert
    expect(answer).toEqual({ kind: 'hidden', code: 'entity_not_live', reason: 'This entity isn’t live yet.' })
  })

  it('keeps an inactive entity’s history readable and exportable', () => {
    // Act
    const answers = ([VIEW_BANKING, EXPORT] satisfies Permission[]).map(
      (permission) => access(entityAs('viewer', 'inactive'), permission).kind,
    )

    // Assert
    expect(answers).toEqual(['allowed', 'allowed'])
  })
})
