import type { Role } from '@/api/contract'

export type ShellEntity = { id: string; name: string; role: Role; approvals: number }

// ponytail: static counts until the approvals and notifications slices serve them.
export const BELL_COUNT = 4
export const APPROVALS: Record<string, number> = { acme: 4 }
