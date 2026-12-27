import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { endpoints, type InternalTransfer, type Transaction } from '@/contract'
import { apiClient } from '@/web/api/client'
import {
  createOptimisticCollection,
  useOptimisticRows,
  type OptimisticCollection,
} from '@/web/api/optimistic-collection'
import { isClientError } from '@/web/api/query-client'
import { queryKeys } from '@/web/api/query-keys'
import { formatAmount } from '@/web/lib/money'
import { toast } from '@/web/lib/toast'
import { transactionsQuery } from '../api'

/** A transfer not saved yet: what was asked for, and the line it will leave in the sending account's ledger. */
export type UnsavedTransfer = { id: string; asked: InternalTransfer; line: Transaction }

function sayItMoved({ amount, currency, description }: Transaction) {
  toast.success('Transfer made', { description: `${description}, ${formatAmount(-amount, currency)} ${currency}` })
}

function sayWhyNot(error: unknown) {
  const why = isClientError(error) ? error.message : 'Nothing was moved. Try again.'
  toast.error('Transfer not made', { description: why })
}

function createTransfers(queryClient: QueryClient) {
  return createOptimisticCollection<UnsavedTransfer>({
    name: 'internal-transfers',
    queryClient,
    create: async ({ id, asked }) => {
      const line = await apiClient.send(endpoints.internalTransfer, asked, { idempotencyKey: id })

      // Into the ledger at once, so the line is there as the unsaved row leaves, whatever the refetch below does.
      queryClient.setQueryData(transactionsQuery(line.entityId).queryKey, (ledger) => ledger && [line, ...ledger])
      sayItMoved(line)
      // Both sides' balances, ledgers and counts, and the parent's estimate of a sub-account: all under one key.
      void queryClient.invalidateQueries({ queryKey: queryKeys.entities.all })
    },
    onNotSaved: sayWhyNot,
  })
}

/** One collection per client, so a transfer sent from one page still shows on the next. */
const transfers = new WeakMap<QueryClient, OptimisticCollection<UnsavedTransfer>>()

export function useTransfers() {
  const queryClient = useQueryClient()
  const existing = transfers.get(queryClient)
  if (existing) return existing

  const created = createTransfers(queryClient)
  transfers.set(queryClient, created)

  return created
}

/** The transfers out of an account that aren't saved yet, each with where it has got to. */
export function useUnsavedTransfers(accountId: string) {
  return useOptimisticRows(useTransfers()).filter((transfer) => transfer.line.accountId === accountId)
}
