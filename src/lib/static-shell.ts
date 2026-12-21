import type { Role } from '@/components/badges'

// ponytail: static shell data until GET /me (slice 0.5) and GET /entities (slice 1.2) replace it.
export type ShellEntity = { id: string; name: string; role: Role; approvals: number }

export const ME = { name: 'Andrew Mensah', email: 'andrew@acmecorp.co.uk' }
export const ENTITY_COUNT = 13
export const BELL_COUNT = 4

export const ENTITIES: Record<string, ShellEntity> = {
  acme: { id: 'acme', name: 'Acme Corp', role: 'Administrator', approvals: 4 },
}
