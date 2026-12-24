import { queryOptions } from '@tanstack/react-query'
import { endpoints } from '@/contract'
import { apiClient } from '@/web/api/client'
import { entityKeys } from '@/web/api/entities'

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
