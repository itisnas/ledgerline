import { MutationObserver, type QueryClient } from '@tanstack/react-query'
import { createCollection, localOnlyCollectionOptions, useLiveQuery } from '@tanstack/react-db'
import { ApiError, isStillRunning } from './client'
import { onForgetFailedWrites } from './failed-writes'
import { isClientError } from './query-client'

/**
 * The optimistic-write pattern every screen that creates things uses (spec: “Writes never fail silently”). It holds the
 * rows the server hasn't saved, which a screen shows among its own list's.
 *
 * - A new row shows at once, marked `saving`. Once saved it leaves: `create` has put it in the screen's list by then.
 * - If the write fails, the row stays, marked `failed`, until the user retries or dismisses it.
 * - The row's id is its Idempotency-Key, so a retry can never create it twice.
 *   (So never reuse an id for a different row: the server would refuse it.)
 * - A write the server turned down is `refused`, not `failed`: sent again as it is, it would be turned down again.
 *   One whose first send is still running is `failed`, as sending it again finds out how that went.
 * - Writes go through TanStack Query, so they pause while the browser is offline and resume when it's back.
 */

export type WriteStatus = 'saving' | 'failed' | 'refused'

/** Rows are created in the browser, so they carry their own id. */
type Row = { id: string }

type Options<T extends Row> = {
  /** Names the collection, so it must be unique. */
  name: string
  /** Sends one row, with its id as the Idempotency-Key, and puts what the server saved in the screen's list. */
  create: (row: T) => Promise<void>
  /** Says why a write failed, as a toast: its row may be on a page nobody is looking at. */
  onNotSaved: (error: unknown) => void
  queryClient: QueryClient
}

/**
 * A write that failed. The row is kept nested, exactly as it was sent: rows that TanStack DB hands back
 * gain read-only `$` fields, which must not go back to the server on a retry.
 */
type FailedWrite<T> = { id: string; row: T; status: 'failed' | 'refused' }

/**
 * HTTP and network failures mean “not saved”; `fetch` reports a network failure as a TypeError.
 * Anything else is a bug, and must not hide behind “Not saved”.
 */
function isWriteError(error: unknown) {
  return error instanceof ApiError || error instanceof TypeError
}

/** The server's last word on a write. */
const isRefusal = (error: unknown) => isClientError(error) && !isStillRunning(error)

/** Sends one new row. As a TanStack Query mutation it waits while offline and resumes when back online. */
function sendRow<T extends Row>({ queryClient, create }: Options<T>, row: T) {
  return new MutationObserver(queryClient, { mutationFn: create }).mutate(row)
}

/** Rows whose write failed. They live only in this browser until retried or dismissed. */
function createFailedWrites<T extends Row>(name: string) {
  return createCollection(
    localOnlyCollectionOptions<FailedWrite<T>, string>({ id: `${name}-failed`, getKey: (write) => write.id }),
  )
}

type FailedWrites<T extends Row> = ReturnType<typeof createFailedWrites<T>>

/** Keeps a row that wasn't saved, and says so. Any other error is a bug, which its caller throws on. */
function recordFailure<T extends Row>(row: T, error: unknown, failed: FailedWrites<T>, options: Options<T>) {
  if (!isWriteError(error)) return

  failed.insert({ id: row.id, row, status: isRefusal(error) ? 'refused' : 'failed' })
  options.onNotSaved(error)
}

/** Rows being sent, each leaving as its write ends. */
function createSending<T extends Row>(options: Options<T>, failed: FailedWrites<T>) {
  return createCollection(
    localOnlyCollectionOptions<T, string>({
      id: `${options.name}-sending`,
      getKey: (row) => row.id,
      onInsert: async ({ transaction }) => {
        for (const { modified } of transaction.mutations) {
          try {
            await sendRow(options, modified)
          } catch (error) {
            // Recorded before TanStack DB rolls the optimistic row back, so the row is never missing.
            recordFailure(modified, error, failed, options)
            throw error
          }
        }
      },
    }),
  )
}

function withStatus<T extends Row>(row: T, status: WriteStatus) {
  return { ...row, status }
}

/** Every row not saved yet. A failed copy wins over a row being rolled back. */
function mergeRows<T extends Row>(sending: T[], failed: FailedWrite<T>[]) {
  const failedIds = new Set(failed.map((write) => write.id))

  return [
    ...sending.filter((row) => !failedIds.has(row.id)).map((row) => withStatus(row, 'saving')),
    ...failed.map((write) => withStatus(write.row, write.status)),
  ]
}

export function createOptimisticCollection<T extends Row>(options: Options<T>) {
  const failed = createFailedWrites<T>(options.name)
  const sending = createSending<T>(options, failed)

  /** Shows the row at once; resolves when it is saved or has been kept as failed. */
  async function insert(row: T) {
    try {
      await sending.insert(row).when('settled')
      sending.delete(row.id)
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

  onForgetFailedWrites(options.queryClient, () => failed.toArray.forEach((write) => dismiss(write.id)))

  return { sending, failed, insert, retry, dismiss }
}

export type OptimisticCollection<T extends Row> = ReturnType<typeof createOptimisticCollection<T>>

/** What a screen renders: every row not saved yet with its status, kept up to date. */
export function useOptimisticRows<T extends Row>({ sending, failed }: OptimisticCollection<T>) {
  const sent = useLiveQuery(() => sending)
  const notSent = useLiveQuery(() => failed)

  return mergeRows(sent.data ?? [], notSent.data ?? [])
}
