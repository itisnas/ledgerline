import type { Role } from '@/contract'

export type ShellEntity = { id: string; name: string; role: Role }

// ponytail: a static count until the notifications slice serves it.
export const BELL_COUNT = 4

// ponytail: the console's counts from its seed (unassigned Omicron and Sigma; 2 sub-account and 1 virtual IBAN
// request), until the queue (3.2) and the requests queue (4.9) serve them.
export const UNASSIGNED_APPLICATIONS = 2
export const PENDING_REQUESTS = 3
