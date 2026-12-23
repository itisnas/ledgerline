import type { Role } from '@/contract'

export type ShellEntity = { id: string; name: string; role: Role }

// ponytail: static counts until the approvals and notifications slices serve them.
export const BELL_COUNT = 4
export const APPROVALS: Record<string, number> = { acme: 4 }

// ponytail: the console's counts from its seed (unassigned Omicron and Sigma; 2 sub-account and 1 virtual IBAN
// request),
// until the queue (3.2), the bell's list of new cases and resubmissions (3.7) and the requests queue (4.9) serve them.
export const CONSOLE_BELL_COUNT = 3
export const UNASSIGNED_APPLICATIONS = 2
export const PENDING_REQUESTS = 3
