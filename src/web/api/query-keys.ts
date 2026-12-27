/**
 * Every query and mutation key, in one place, so what a refetch reaches can be read off here: a key takes in those that
 * start with it. A mutation has a key only where something watches for it.
 */
export const queryKeys = {
  me: ['me'],
  health: ['health'],
  demo: {
    health: ['__demo', 'health'],
    settings: ['__demo', 'settings'],
  },
  /** Every sign-in step's key starts with `auth`, so starting a session can keep them. */
  auth: {
    all: ['auth'],
    mfa: ['auth', 'mfa'],
    verifyEmail: ['auth', 'verify-email'],
  },
  activity: ['activity'],
  entities: {
    all: ['entities'],
    /** Across every entity. Under `all`, as an approved request becomes one of them. */
    subAccountRequests: ['entities', 'sub-account-requests'],
    summary: (id: string) => ['entities', id, 'summary'],
    preview: (id: string) => ['entities', id, 'preview'],
    accounts: (id: string) => ['entities', id, 'accounts'],
    payments: (id: string) => ['entities', id, 'payments'],
    trades: (id: string) => ['entities', id, 'trades'],
    subAccounts: (id: string) => ['entities', id, 'sub-accounts'],
    ibanRequests: (id: string) => ['entities', id, 'iban-requests'],
    transactions: (id: string) => ['entities', id, 'transactions'],
  },
  applications: {
    all: ['applications'],
    one: (id: string) => ['applications', id],
  },
  /** Mutations: the changes to an application's people. */
  peopleChanges: (applicationId: string) => ['people', applicationId],
  companiesHouse: (q: string) => ['companies-house', q.toLowerCase()],
  compliance: {
    all: ['compliance'],
    queue: ['compliance', 'queue'],
    requests: ['compliance', 'requests'],
    reviewers: ['compliance', 'reviewers'],
    audit: ['compliance', 'audit'],
    case: (id: string) => ['compliance', 'case', id],
    /** Mutations: a case's checks being saved. */
    checks: (id: string) => ['compliance', 'case', id, 'checks'],
    /** Mutations: a request being approved or rejected. */
    decision: (id: string) => ['compliance', 'requests', id, 'decision'],
  },
}
