import { useRef } from 'react'
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import {
  endpoints,
  type AccountListing,
  type Payee,
  type PayeesAsked,
  type Payment,
  type PaymentsAsked,
  type RequestSubAccount,
  type RequestVirtualIban,
  type TransactionLine,
  type TransactionsAsked,
} from '@/contract'
import { apiClient } from '@/web/api/client'
import { everyItem } from '@/web/api/every-item'
import { toastOnFailure } from '@/web/api/query-client'
import { queryKeys } from '@/web/api/query-keys'

/** An entity in onboarding's sample data: critical, so awaited by its pages' loader. */
export function previewQuery(id: string) {
  return queryOptions({
    queryKey: queryKeys.entity(id).preview,
    queryFn: () => apiClient.get(endpoints.entityPreview, undefined, { id }),
  })
}

/** A page of the entity's payments, filtered and sorted by the server. */
export function paymentsQuery(id: string, asked: PaymentsAsked) {
  return queryOptions({
    queryKey: queryKeys.entity(id).payments(asked),
    queryFn: () => apiClient.get(endpoints.entityPayments, undefined, { id, ...asked }),
  })
}

/** One payment, with its history, approvals and bank details. */
export function paymentQuery(id: string, paymentId: string) {
  return queryOptions({
    queryKey: queryKeys.entity(id).payment(paymentId),
    queryFn: () => apiClient.get(endpoints.entityPayment, undefined, { id, paymentId }),
  })
}

/** The dashboard shows the latest few; "View all" has the rest. */
export const RECENT = 5

/** The payments last updated, for the dashboard. */
export const recentPaymentsQuery = (id: string) => paymentsQuery(id, { pageSize: RECENT })

export function tradesQuery(id: string) {
  return queryOptions({
    queryKey: queryKeys.entity(id).trades,
    queryFn: () => apiClient.get(endpoints.entityTrades, undefined, { id }),
  })
}

/** A page of the entity's saved payees, by name. */
export function payeesQuery(id: string, asked: PayeesAsked) {
  return queryOptions({
    queryKey: queryKeys.entity(id).payees(asked),
    queryFn: () => apiClient.get(endpoints.entityPayees, undefined, { id, ...asked }),
  })
}

export function subAccountsQuery(id: string) {
  return queryOptions({
    queryKey: queryKeys.entity(id).subAccounts,
    queryFn: () => apiClient.get(endpoints.entitySubAccounts, undefined, { id }),
  })
}

/** A page of the entity's ledger, filtered by the server, the latest line first. */
export function transactionsQuery(id: string, asked: TransactionsAsked) {
  return queryOptions({
    queryKey: queryKeys.entity(id).transactions(asked),
    queryFn: () => apiClient.get(endpoints.entityTransactions, undefined, { id, ...asked }),
  })
}

/** An account's page shows the latest few of its lines; "View all" has the rest. */
export const LATEST_LINES = 25

export const latestTransactionsQuery = (id: string, accountId: string) =>
  transactionsQuery(id, { accountId, pageSize: LATEST_LINES })

/** One line, with who paid in. */
export function transactionQuery(id: string, transactionId: string) {
  return queryOptions({
    queryKey: queryKeys.entity(id).transaction(transactionId),
    queryFn: () => apiClient.get(endpoints.entityTransaction, undefined, { id, transactionId }),
  })
}

/** The filters to export, and what saves the lines they leave: this export's own, even once another page is open. */
type Export = { asked: TransactionsAsked; save: (lines: TransactionLine[]) => void }

/** Fetches every line asked for, not only a page, then saves them. */
export function useExportTransactions(id: string) {
  return useMutation({
    mutationFn: ({ asked }: Export) =>
      everyItem((page) => apiClient.get(endpoints.entityTransactions, undefined, { id, ...asked, ...page })),
    meta: toastOnFailure('We couldn’t export the transactions. Try again.'),
    onSuccess: (lines, { save }) => save(lines),
  })
}

/** The payments to export, by their filters, and what saves them. */
interface PaymentsExport {
  asked: PaymentsAsked
  save: (payments: Payment[]) => void
}

/** Fetches every payment asked for, not only a page, then saves them. */
export function useExportPayments(id: string) {
  return useMutation({
    mutationFn: ({ asked }: PaymentsExport) =>
      everyItem((page) => apiClient.get(endpoints.entityPayments, undefined, { id, ...asked, ...page })),
    meta: toastOnFailure('We couldn’t export the payments. Try again.'),
    onSuccess: (payments, { save }) => save(payments),
  })
}

/** The payees to export, by their filters, and what saves them. */
interface PayeesExport {
  asked: PayeesAsked
  save: (payees: Payee[]) => void
}

/** Fetches every payee asked for, not only a page, then saves them. */
export function useExportPayees(id: string) {
  return useMutation({
    mutationFn: ({ asked }: PayeesExport) =>
      everyItem((page) => apiClient.get(endpoints.entityPayees, undefined, { id, ...asked, ...page })),
    meta: toastOnFailure('We couldn’t export the payees. Try again.'),
    onSuccess: (payees, { save }) => save(payees),
  })
}

/** The months an account has statements for, the latest first. */
export function statementsQuery(id: string, accountId: string) {
  return queryOptions({
    queryKey: queryKeys.entity(id).accountStatements(accountId),
    queryFn: () => apiClient.get(endpoints.accountStatements, undefined, { id, accountId }),
  })
}

export function statementQuery(id: string, accountId: string, month: string) {
  return queryOptions({
    queryKey: queryKeys.entity(id).accountStatement(accountId, month),
    queryFn: () => apiClient.get(endpoints.accountStatement, undefined, { id, accountId, month }),
  })
}

export function ibanRequestsQuery(id: string) {
  return queryOptions({
    queryKey: queryKeys.entity(id).ibanRequests,
    queryFn: () => apiClient.get(endpoints.virtualIbanRequests, undefined, { id }),
  })
}

/**
 * One Idempotency-Key per request until it succeeds. Sending the same details again after a failure reuses it, so the
 * server writes them once; different details get a new key, since the server refuses one already used for another request.
 */
function useRetryKey() {
  const last = useRef<{ sent: string; key: string } | undefined>(undefined)

  function keyFor(body: unknown) {
    const sent = JSON.stringify(body)
    if (last.current?.sent !== sent) last.current = { sent, key: crypto.randomUUID() }

    return last.current.key
  }

  function forget() {
    last.current = undefined
  }

  return { keyFor, forget }
}

/**
 * Sends a virtual IBAN request, sent again with the same key after a failure; the requests and the summary that counts
 * them are asked for again.
 */
export function useRequestIban(id: string) {
  const queryClient = useQueryClient()
  const retryKey = useRetryKey()

  return useMutation({
    mutationFn: (asked: RequestVirtualIban) =>
      apiClient.send(endpoints.requestVirtualIban, asked, { params: { id }, idempotencyKey: retryKey.keyFor(asked) }),
    meta: toastOnFailure('We couldn’t send the request. Try again.'),
    onSuccess: () => {
      retryKey.forget()

      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.entity(id).ibanRequests }),
        queryClient.invalidateQueries({ queryKey: queryKeys.entity(id).summary }),
      ])
    },
  })
}

/**
 * Sends a sub-account request, sent again with the same key after a failure; the requests and the summary that counts
 * them are asked for again.
 */
export function useRequestSubAccount() {
  const queryClient = useQueryClient()
  const retryKey = useRetryKey()

  return useMutation({
    mutationFn: (asked: RequestSubAccount) =>
      apiClient.send(endpoints.requestSubAccount, asked, { idempotencyKey: retryKey.keyFor(asked) }),
    meta: toastOnFailure('We couldn’t send the request. Try again.'),
    onSuccess: (_sent, { entityId }) => {
      retryKey.forget()

      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.entities.subAccountRequests }),
        queryClient.invalidateQueries({ queryKey: queryKeys.entity(entityId).summary }),
      ])
    },
  })
}

/** The account the address names, or the page isn't there. */
export function accountOf(accounts: AccountListing[], accountId: string) {
  const account = accounts.find((candidate) => candidate.id === accountId)
  if (!account) throw notFound()

  return account
}
