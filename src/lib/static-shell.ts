import type { Role } from '@/components/badges'

// ponytail: static entity data until GET /entities (slice 1.2) replaces it.
export type ShellEntity = { id: string; name: string; role: Role; approvals: number }

export const ENTITY_COUNT = 13
export const BELL_COUNT = 4

export const ENTITIES: Record<string, ShellEntity> = {
  acme: { id: 'acme', name: 'Acme Corp', role: 'Administrator', approvals: 4 },
}
