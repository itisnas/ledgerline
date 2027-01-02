import type { Person } from '@/contract'

/** The seeded clients' ids, shared by every seed table. */
export const ANDREW_ID = 'u-andrew'

/** Andrew, as the payments and requests they made name them. */
export const ANDREW: Person = { id: ANDREW_ID, name: 'Andrew Mensah' }

/** The first-time user from the sign-up flow (spec: seed data). */
export const SAM_ID = 'u-sam'

/** The compliance team, as the records they left name them. */
export const NADIA: Person = { id: 'u-nadia', name: 'Nadia Karim' }
export const OWEN: Person = { id: 'u-owen', name: 'Owen Price' }

/** Who else approves Acme's payments (spec: Acme Corp users). Neither signs in. */
export const PRIYA: Person = { id: 'u-priya', name: 'Priya Shah' }
export const TOM: Person = { id: 'u-tom', name: 'Tom Ellis' }
