import { MutationObserver, type QueryClient } from '@tanstack/react-query'
import { createCollection, localOnlyCollectionOptions, useLiveQuery } from '@tanstack/react-db'
import { queryCollectionOptions } from '@tanstack/query-db-collection'
import { ApiError, apiClient } from './client'
import type { Endpoint } from '@/contract'

/**
 * The optimistic-write pattern every screen that creates things uses (spec: “Writes never fail silently”).
 *
 * - A new row shows at once, marked `saving`.
 * - If the write fails, the row stays where it was, marked `failed`, until the user retries or dismisses it.
 * - The row's id is its Idempotency-Key, so a retry can never create it twice.
 *   (So never reuse an id for a different row: the server would replay the first one.)
 * - Writes go through TanStack Query, so they pause while the browser is offline and resume when it's back.
 */

type WriteStatus = 'saving' | 'saved' | 'failed'

/** Rows are created in the browser, so they carry their own id. */
type Row = { id: string }

type Options<T extends Row> = {
  /** Also the query key, so it must be unique. */
  name: string
  /** Lists the rows. */
  list: Endpoint<T[]>
  /** Creates one row, sent as the body, and answers with the server's copy. */
  create: Endpoint<T, T>
  queryClient: QueryClient
  /** The screen's sort. A failed row is sorted with the rest, so it stays where it was. */
  order: (a: T, b: T) => number
}

/**
 * A write that failed. The row is kept nested, exactly as it was sent: rows that TanStack DB hands back
 * gain read-only `$` fields, which must not go back to the server on a retry.
 */
type FailedWrite<T> = { id: string; row: T }

/**
 * HTTP and network failures mean “not saved”; `fetch` reports a network failure as a TypeError.
 * Anything else is a bug, and must not hide behind “Not saved”.
 */
function isWriteError(error: unknown) {
  return error instanceof ApiError || error instanceof TypeError
}

/** Sends one new row. As a TanStack Query mutation it waits while offline and resumes when back online. */
function sendRow<T extends Row>(queryClient: QueryClient, create: Endpoint<T, T>, row: T) {
  const observer = new MutationObserver(queryClient, {
    mutationFn: (newRow: T) => apiClient.send(create, newRow, { idempotencyKey: newRow.id }),
  })

  return observer.mutate(row)
}

/** Rows whose write failed. They live only in this browser until retried or dismissed. */
function createFailedWrites<T extends Row>(name: string) {
  return createCollection(
    localOnlyCollectionOptions<FailedWrite<T>, string>({ id: `${name}-failed`, getKey: (write) => write.id }),
  )
}

type FailedWrites<T extends Row> = ReturnType<typeof createFailedWrites<T>>

/** The rows the server has, plus the ones still being sent. */
function createServerRows<T extends Row>({ name, list, create, queryClient }: Options<T>, failed: FailedWrites<T>) {
  return createCollection(
    queryCollectionOptions({
      id: name,
      queryKey: [name],
      queryFn: () => apiClient.get(list),
      queryClient,
      getKey: (row: T) => row.id,
      onInsert: async ({ transaction, collection }) => {
        for (const { modified } of transaction.mutations) {
          try {
            // The server's copy replaces the optimistic row. No refetch, so a failing GET can't lose a saved row.
            await collection.utils.writeInsert(await sendRow(queryClient, create, modified))
          } catch (error) {
            // Recorded before TanStack DB rolls the optimistic row back, so the row is never missing.
            if (isWriteError(error)) failed.insert({ id: modified.id, row: modified })
            throw error
          }
        }
      },
    }),
  )
}

/** A row from the server collection. TanStack DB marks one still being sent with `$hasPendingWrites`. */
type SentRow<T> = T & { $hasPendingWrites?: boolean }

function withStatus<T extends Row>(row: T, status: WriteStatus) {
  return { ...row, status }
}

/** Server rows and failed rows as one list, in the screen's order. A failed copy wins over a row being rolled back. */
function mergeRows<T extends Row>(sent: SentRow<T>[], failed: FailedWrite<T>[], order: Options<T>['order']) {
  const failedIds = new Set(failed.map((write) => write.id))
  const stillSent = sent.filter((row) => !failedIds.has(row.id))

  return [
    ...stillSent.map((row) => withStatus(row, row.$hasPendingWrites ? 'saving' : 'saved')),
    ...failed.map((write) => withStatus(write.row, 'failed')),
  ].sort(order)
}

export function createOptimisticCollection<T extends Row>(options: Options<T>) {
  const failed = createFailedWrites<T>(options.name)
  const collection = createServerRows<T>(options, failed)

  /** Shows the row at once; resolves when it is saved or has been kept as failed. */
  async function insert(row: T) {
    try {
      await collection.insert(row).when('settled')
    } catch (error) {
      // A failed write is already on screen as “Not saved”; anything else is a bug.
      if (!isWriteError(error)) throw error
    }
  }

  /** Sends a failed row again, with the same id and so the same Idempotency-Key. */
  async function retry(id: string) {
    const write = failed.get(id)
    if (!write) return

    const saved = insert(write.row)
    // The optimistic row is already showing, so removing the failed copy now leaves no gap.
    failed.delete(id)
    await saved
  }

  function dismiss(id: string) {
    if (failed.has(id)) failed.delete(id)
  }

  /** The rows right now. Screens use `useOptimisticRows`, which updates as they change. */
  function rows() {
    return mergeRows(collection.toArray, failed.toArray, options.order)
  }

  return { collection, failed, order: options.order, rows, insert, retry, dismiss }
}

export type OptimisticCollection<T extends Row> = ReturnType<typeof createOptimisticCollection<T>>

/** What a screen renders: every row with its status, kept up to date. */
export function useOptimisticRows<T extends Row>({ collection, failed, order }: OptimisticCollection<T>) {
  const sent = useLiveQuery(() => collection)
  const notSent = useLiveQuery(() => failed)

  return mergeRows(sent.data ?? [], notSent.data ?? [], order)
}
