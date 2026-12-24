import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { endpoints, type Account, type RequestVirtualIban } from '@/contract'
import { apiClient } from '@/web/api/client'
import { entityKeys } from '@/web/api/entities'
import { toastOnFailure } from '@/web/api/query-client'

export function paymentsQuery(id: string) {
  return queryOptions({
    queryKey: entityKeys.payments(id),
    queryFn: ({ signal }) => apiClient.get(endpoints.entityPayments, signal, { id }),
  })
}

export function tradesQuery(id: string) {
  return queryOptions({
    queryKey: entityKeys.trades(id),
    queryFn: ({ signal }) => apiClient.get(endpoints.entityTrades, signal, { id }),
  })
}

export function subAccountsQuery(id: string) {
  return queryOptions({
    queryKey: entityKeys.subAccounts(id),
    queryFn: ({ signal }) => apiClient.get(endpoints.entitySubAccounts, signal, { id }),
  })
}

export function transactionsQuery(id: string) {
  return queryOptions({
    queryKey: entityKeys.transactions(id),
    queryFn: ({ signal }) => apiClient.get(endpoints.entityTransactions, signal, { id }),
  })
}

export function ibanRequestsQuery(id: string) {
  return queryOptions({
    queryKey: entityKeys.ibanRequests(id),
    queryFn: ({ signal }) => apiClient.get(endpoints.virtualIbanRequests, signal, { id }),
  })
}

/** Sends a virtual IBAN request; the requests and the summary that counts them are asked for again. */
export function useRequestIban(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (asked: RequestVirtualIban) => apiClient.send(endpoints.requestVirtualIban, asked, { params: { id } }),
    meta: toastOnFailure('We couldn’t send the request. Try again.'),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: entityKeys.ibanRequests(id) }),
        queryClient.invalidateQueries({ queryKey: entityKeys.summary(id) }),
      ]),
  })
}

/** The account the address names, or the page isn't there. */
export function accountOf(accounts: Account[], accountId: string) {
  const account = accounts.find((candidate) => candidate.id === accountId)
  if (!account) throw notFound()

  return account
}
