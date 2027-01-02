import {
  PROBLEM_CODE,
  endpoints,
  type Account,
  type AccountListing,
  type Entity,
  type Me,
  type RequestSubAccount,
  type RequestVirtualIban,
  type SubAccount,
} from '@/contract'
import { MANAGE_PAYEES, REQUEST_IBANS, REQUEST_SUB_ACCOUNTS } from '@/domain/banking/access'
import { inReview, newRequest } from '@/domain/banking/requests'
import { isSubAccount } from '@/domain/banking/sub-accounts'
import { awaitingApproval, type Approver } from '@/domain/banking/approvals'
import { ledgerOf, matchingLines, withBalances, withoutPayer } from '@/domain/banking/ledger'
import { deleteIsBlocked, matchingPayees, payeeListing, payeeSummary, type SavedPayee } from '@/domain/banking/payees'
import { paymentDetails } from '@/domain/banking/payment-details'
import { asListed, currenciesPaidIn, matchingPayments, paymentCounts, sortedPayments } from '@/domain/banking/payments'
import { statementOf, statementsOf } from '@/domain/banking/statements'
import { transferRelatives } from '@/domain/banking/transfers'
import { personOf } from '@/domain/names'
import { pageOf } from '@/domain/paging'
import { isApplication, isInPreview, progressOf } from '@/domain/onboarding/applications'
import { route, routeWithBody, routeWithQuery } from '../http'
import { latency } from '../latency'
import { SAMPLE_PREVIEW } from '../seeds/preview'
import { applicationsOf, settle } from '../store/applications'
import type { StoredApplication, StoredEntity } from '../store/db'
import {
  accountsOf,
  childrenOf,
  entitiesOf,
  ibanRequestsOf,
  payeeOf,
  payeesOf,
  paymentsOf,
  storeIbanRequest,
  storePayee,
  storeSubAccountRequest,
  subAccountRequestsOf,
  tradesOf,
  transactionsOf,
} from '../store/entities'
import { refused, withUser } from '../guards'
import { problem } from '../responses'

/** Everyone who might approve an entity's payments, the signed-in user first. */
const teamOf = ({ role, approvalLimit, colleagues = [] }: StoredEntity, user: Me): Approver[] => [
  { ...personOf(user), role, approvalLimit },
  ...colleagues,
]

/**
 * An entity's onboarding progress comes from its application, and what waits for approval from its payments, so
 * neither can disagree with what it counts.
 */
function toEntity(stored: StoredEntity, applications: StoredApplication[], user: Me): Entity {
  const { userId: _owner, colleagues: _colleagues, ...entity } = stored
  if (isApplication(entity)) {
    return { ...entity, ...progressOf(applications.find((application) => application.id === entity.id)) }
  }

  const [approver] = teamOf(stored, user)
  const waiting = awaitingApproval(paymentsOf(entity.id), approver)

  return { ...entity, awaitingApproval: waiting }
}

/** An account as its entity lists it: its ledger counted. */
function toListing(account: Account): AccountListing {
  return { ...account, transactions: ledgerOf(transactionsOf(account.entityId), account.id).length }
}

/** An entity's whole ledger, each line with the balance it left. */
const balancedLedger = (entityId: string) => withBalances(transactionsOf(entityId), accountsOf(entityId))

/** A sub-account as its parent lists it: its accounts counted, their balances together. */
function toSubAccount({ id, name, status, purpose }: StoredEntity): SubAccount {
  const accounts = accountsOf(id)
  if (!accounts.length) throw new Error(`Sub-account ${id} has no accounts`)

  return {
    id,
    name,
    status,
    purpose,
    iban: accounts[0].iban,
    accounts: accounts.length,
    balances: accounts.flatMap((account) => account.balances),
  }
}

/** Made now, for this entity, by the signed-in user. */
const madeNow = (entity: StoredEntity, user: Me) => ({
  id: crypto.randomUUID(),
  entityId: entity.id,
  requestedBy: personOf(user),
  requestedAt: new Date().toISOString(),
})

function requestIban(entity: StoredEntity, asked: RequestVirtualIban, user: Me) {
  const request = newRequest(asked, madeNow(entity, user))
  storeIbanRequest(request)

  return request
}

function requestSubAccount(parent: StoredEntity, asked: RequestSubAccount, user: Me) {
  if (isSubAccount(parent)) return problem(PROBLEM_CODE.sub_account_cannot_be_parent)

  const request = newRequest(asked, madeNow(parent, user))
  storeSubAccountRequest(request)

  return request
}

/** Runs `then` on one of the signed-in user's entities: 401 when signed out, 404 for one that isn't theirs. */
function withEntity<Result>(id: string, then: (entity: StoredEntity, user: Me) => Result) {
  return withUser((user) => {
    settle()
    const entity = entitiesOf(user.id).find((candidate) => candidate.id === id)
    if (!entity) return problem(PROBLEM_CODE.entity_not_found)

    return then(entity, user)
  })
}

/** As `withEntity`, on one of its accounts: 404 for one it doesn't hold. */
function withAccount<Result>(id: string, accountId: string, then: (account: Account) => Result) {
  return withEntity(id, () => {
    const account = accountsOf(id).find((candidate) => candidate.id === accountId)
    if (!account) return problem(PROBLEM_CODE.account_not_found)

    return then(account)
  })
}

/** As `withEntity`, on one of its payees, deleted or not: 403 for a user who may not change it, 404 for one it hasn't. */
function withManagedPayee<Result>(id: string, payeeId: string, then: (payee: SavedPayee) => Result) {
  return withEntity(id, (entity) => {
    const refusal = refused(entity, MANAGE_PAYEES)
    if (refusal) return refusal

    const payee = payeeOf(id, payeeId)
    if (!payee) return problem(PROBLEM_CODE.payee_not_found)

    return then(payee)
  })
}

export const entityHandlers = [
  route(endpoints.entities, async () => {
    await latency()

    return withUser((user) => {
      const applications = applicationsOf(user.id)

      return entitiesOf(user.id).map((entity) => toEntity(entity, applications, user))
    })
  }),

  route(endpoints.entitySummary, async ({ id }) => {
    await latency('critical')

    return withEntity(id, (entity, user) => ({
      accounts: accountsOf(id).length,
      ibanRequests: ibanRequestsOf(id).length,
      ibanRequestsInReview: ibanRequestsOf(id).filter(inReview).length,
      subAccountRequests: subAccountRequestsOf(user.id).filter(({ entityId }) => entityId === id).length,
      relatedAccounts: transferRelatives(entity, entitiesOf(user.id)).flatMap((relative) => accountsOf(relative.id))
        .length,
      payments: paymentCounts(paymentsOf(id)),
      paymentCurrencies: currenciesPaidIn(paymentsOf(id)),
      payees: payeeSummary(payeesOf(id)),
    }))
  }),

  route(endpoints.entityPreview, async ({ id }) => {
    await latency('critical')

    return withEntity(id, (entity) => (isInPreview(entity) ? SAMPLE_PREVIEW : problem(PROBLEM_CODE.preview_not_found)))
  }),

  route(endpoints.entityAccounts, async ({ id }) => {
    await latency('accounts')

    return withEntity(id, () => accountsOf(id).map(toListing))
  }),

  routeWithQuery(endpoints.entityPayments, async ({ page, pageSize, sort, ...filter }, { id }) => {
    await latency('payments')

    return withEntity(id, () => {
      const found = matchingPayments(paymentsOf(id).map(asListed), filter)

      return pageOf(sortedPayments(found, sort), { page, pageSize })
    })
  }),

  route(endpoints.entityPayment, async ({ id, paymentId }) => {
    await latency('payments')

    return withEntity(id, (entity, user) => {
      const payment = paymentsOf(id).find((candidate) => candidate.id === paymentId)
      if (!payment) return problem(PROBLEM_CODE.payment_not_found)

      return paymentDetails(payment, teamOf(entity, user))
    })
  }),

  routeWithQuery(endpoints.entityPayees, async ({ page, pageSize, ...filter }, { id }) => {
    await latency()

    return withEntity(id, () => {
      const found = pageOf(matchingPayees(payeesOf(id), filter), { page, pageSize })
      const payments = paymentsOf(id)

      return { ...found, items: found.items.map((payee) => payeeListing(payee, payments)) }
    })
  }),

  route(endpoints.deletePayee, async ({ id, payeeId }) => {
    await latency()

    return withManagedPayee(id, payeeId, (payee) => {
      const payments = paymentsOf(id)
      if (deleteIsBlocked(payee, payments)) return problem(PROBLEM_CODE.payee_has_open_payments)

      storePayee({ ...payee, deleted: true })

      return payeeListing(payee, payments)
    })
  }),

  route(endpoints.restorePayee, async ({ id, payeeId }) => {
    await latency()

    return withManagedPayee(id, payeeId, (payee) => {
      storePayee({ ...payee, deleted: false })

      return payeeListing(payee, paymentsOf(id))
    })
  }),

  route(endpoints.entitySubAccounts, async ({ id }) => {
    await latency('subAccounts')

    return withEntity(id, () => childrenOf(id).map(toSubAccount))
  }),

  route(endpoints.subAccountRequests, async () => {
    await latency()

    return withUser((user) => subAccountRequestsOf(user.id))
  }),

  routeWithBody(endpoints.requestSubAccount, async (asked) => {
    await latency()

    return withEntity(
      asked.entityId,
      (entity, user) => refused(entity, REQUEST_SUB_ACCOUNTS) ?? requestSubAccount(entity, asked, user),
    )
  }),

  routeWithQuery(endpoints.entityTransactions, async ({ page, pageSize, ...filter }, { id }) => {
    await latency('transactions')

    return withEntity(id, () => {
      const found = matchingLines(balancedLedger(id), filter)

      return pageOf(found.map(withoutPayer), { page, pageSize })
    })
  }),

  route(endpoints.entityTransaction, async ({ id, transactionId }) => {
    await latency('transactions')

    return withEntity(
      id,
      () => balancedLedger(id).find((line) => line.id === transactionId) ?? problem(PROBLEM_CODE.transaction_not_found),
    )
  }),

  route(endpoints.accountStatements, async ({ id, accountId }) => {
    await latency('critical')

    return withAccount(id, accountId, () => statementsOf(transactionsOf(id), accountId, new Date()))
  }),

  route(endpoints.accountStatement, async ({ id, accountId, month }) => {
    await latency('transactions')

    return withAccount(
      id,
      accountId,
      (account) =>
        statementOf(transactionsOf(id), account, month, new Date()) ?? problem(PROBLEM_CODE.statement_not_found),
    )
  }),

  route(endpoints.virtualIbanRequests, async ({ id }) => {
    await latency('accounts')

    return withEntity(id, () => ibanRequestsOf(id))
  }),

  routeWithBody(endpoints.requestVirtualIban, async (asked, { id }) => {
    await latency()

    return withEntity(id, (entity, user) => refused(entity, REQUEST_IBANS) ?? requestIban(entity, asked, user))
  }),

  route(endpoints.entityTrades, async ({ id }) => {
    await latency('trades')

    return withEntity(id, () => tradesOf(id))
  }),
]
