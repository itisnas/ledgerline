import type { AuditAsked, PayeesAsked, PaymentsAsked, TransactionsAsked } from '@/contract'

// What several keys start with.
const demo = ['__demo']
const auth = ['auth']
const entities = ['entities']
const applications = ['applications']
const compliance = ['compliance']

function entity(id: string) {
  const all = [...entities, id]

  return {
    all,
    summary: [...all, 'summary'],
    preview: [...all, 'preview'],
    accounts: [...all, 'accounts'],
    payments: (asked: PaymentsAsked) => [...all, 'payments', asked],
    payment: (paymentId: string) => [...all, 'payments', paymentId],
    payees: (asked: PayeesAsked) => [...all, 'payees', asked],
    trades: [...all, 'trades'],
    subAccounts: [...all, 'sub-accounts'],
    ibanRequests: [...all, 'iban-requests'],
    transactions: (asked: TransactionsAsked) => [...all, 'transactions', asked],
    transaction: (transactionId: string) => [...all, 'transactions', transactionId],
    statements: [...all, 'statements'],
    accountStatements: (accountId: string) => [...all, 'statements', accountId],
    accountStatement: (accountId: string, month: string) => [...all, 'statements', accountId, month],
  }
}

/**
 * Every query key, in one place, so what a refetch reaches can be read off here: refetching a key reaches every key that
 * starts with it.
 */
export const queryKeys = {
  me: ['me'],
  health: ['health'],
  demo: {
    health: [...demo, 'health'],
    settings: [...demo, 'settings'],
  },
  /** Every sign-in step's key starts with `auth`, so starting a session can keep them. */
  auth: {
    all: auth,
    mfa: [...auth, 'mfa'],
    verifyEmail: [...auth, 'verify-email'],
  },
  activity: ['activity'],
  entities: {
    all: entities,
    /** Across every entity. Under `all`, as an approved request becomes one of them. */
    subAccountRequests: [...entities, 'sub-account-requests'],
  },
  entity,
  applications: {
    all: applications,
    one: (id: string) => [...applications, id],
  },
  companiesHouse: (q: string) => ['companies-house', q.toLowerCase()],
  compliance: {
    all: compliance,
    queue: [...compliance, 'queue'],
    requests: [...compliance, 'requests'],
    reviewers: [...compliance, 'reviewers'],
    audit: (asked: AuditAsked) => [...compliance, 'audit', asked],
    auditPeople: [...compliance, 'audit', 'people'],
    case: (id: string) => [...compliance, 'case', id],
  },
}

/** Whether a key is an entity's transactions: any page of them, or one. */
export const isTransactionsKey = ([, , list]: readonly unknown[]) => list === 'transactions'

/** The changes a page watches, to know one is still being saved. A refetch never reaches these. */
export const mutationKeys = {
  rename: (applicationId: string) => ['rename', applicationId],
  peopleChanges: (applicationId: string) => ['people', applicationId],
  caseChecks: (id: string) => ['case-checks', id],
  requestDecision: (id: string) => ['request-decision', id],
}
