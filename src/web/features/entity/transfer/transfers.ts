import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { endpoints, type InternalTransfer, type Transaction, type TransactionLine } from '@/contract'
import { apiClient, isStillRunning } from '@/web/api/client'
import { refetchMoney } from '@/web/api/entities'
import {
  createOptimisticCollection,
  useOptimisticRows,
  type OptimisticCollection,
} from '@/web/api/optimistic-collection'
import { isClientError } from '@/web/api/query-client'
import { formatAmount } from '@/web/lib/money'
import { toast } from '@/web/lib/toast'
import { LATEST_LINES, latestTransactionsQuery } from '../api'

/** A transfer not saved yet: what was asked for, and the line it will leave in the sending account's ledger. */
export type UnsavedTransfer = { id: string; asked: InternalTransfer; line: Transaction }

function sayItMoved({ amount, currency, description }: Transaction) {
  toast.success('Transfer made', { description: `${description}, ${formatAmount(-amount, currency)} ${currency}` })
}

function sayWhyNot(error: unknown) {
  if (isStillRunning(error)) {
    toast.info('This transfer is still going through', { description: 'Try again in a moment.' })
    return
  }

  const why = isClientError(error) ? error.message : 'Nothing was moved. Try again.'
  toast.error('Transfer not made', { description: why })
}

/** Puts a new line at the top of its account's latest ones, once they have been asked for. */
function addToLatest(queryClient: QueryClient, line: TransactionLine) {
  queryClient.setQueryData(
    latestTransactionsQuery(line.entityId, line.accountId).queryKey,
    (latest) => latest && { ...latest, items: [line, ...latest.items].slice(0, LATEST_LINES), total: latest.total + 1 },
  )
}

function createTransfers(queryClient: QueryClient) {
  return createOptimisticCollection<UnsavedTransfer>({
    name: 'internal-transfers',
    queryClient,
    create: async ({ id, asked }) => {
      const line = await apiClient.send(endpoints.internalTransfer, asked, { idempotencyKey: id })

      // Into the account's lines at once, so the line is there as the unsaved row leaves, whatever the refetch below does.
      addToLatest(queryClient, line)
      sayItMoved(line)
      void refetchMoney(queryClient)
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
