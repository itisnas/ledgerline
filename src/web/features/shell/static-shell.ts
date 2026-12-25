import type { Role } from '@/contract'

export type ShellEntity = { id: string; name: string; role: Role }

// ponytail: the console's count from its seed (2 sub-account and 1 virtual IBAN request), until the requests queue
// (4.9) serves it.
export const PENDING_REQUESTS = 3
