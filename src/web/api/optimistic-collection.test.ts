import { onlineManager, type QueryClient } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import type { Endpoint } from '@/contract'
import { api } from '@/server/http'
import { idempotent } from '@/server/idempotency'
import { problem } from '@/server/responses'
import { startMockServer } from '@/test/mock-server'
import { apiClient } from './client'
import { createOptimisticCollection, useOptimisticRows, type OptimisticCollection } from './optimistic-collection'
import { forgetFailedWrites } from './failed-writes'
import { createQueryClient } from './query-client'

// A throwaway, test-only resource: notes on a server that remembers what it was sent.
const Note = z.object({ id: z.string(), text: z.string() })
type Note = z.infer<typeof Note>
const createNote: Endpoint<Note, Note> = {
  method: 'POST',
  path: '/__test/notes',
  access: 'public',
  summary: 'Add a test note.',
  body: Note,
  response: Note,
}

let stored: Note[] = []
let keysSeen: string[] = []

const server = startMockServer(
  http.post(
    api('/__test/notes'),
    idempotent(async ({ request }) => {
      keysSeen.push(request.headers.get('Idempotency-Key') ?? 'missing')
      const note = Note.parse(await request.json())
      stored.push(note)

      return HttpResponse.json(note, { status: 201 })
    }),
  ),
)

function failNextPost(code: 'unavailable' | 'invalid_request' | 'idempotency_key_in_use' = 'unavailable') {
  server.use(
    http.post(
      api('/__test/notes'),
      ({ request }) => {
        keysSeen.push(request.headers.get('Idempotency-Key') ?? 'missing')

        return problem(code)
      },
      { once: true },
    ),
  )
}

/** The screen's own list, which a saved note joins. */
let list: Note[] = []
/** What the screen was told about writes that failed. */
let reasons: unknown[] = []
let notes: OptimisticCollection<Note>
let queryClient: QueryClient

beforeEach(() => {
  stored = []
  keysSeen = []
  list = []
  reasons = []
  queryClient = createQueryClient()
  // The app's QueryClientProvider does this; it is what resumes paused writes when the browser comes back online.
  queryClient.mount()
  notes = createOptimisticCollection<Note>({
    name: 'test-notes',
    create: async (note) => {
      list.push(await apiClient.send(createNote, note, { idempotencyKey: note.id }))
    },
    onNotSaved: (error) => reasons.push(error),
    queryClient,
  })
})

afterEach(() => {
  server.resetHandlers()
  onlineManager.setOnline(true)
})

/** The unsaved rows a screen shows, kept up to date. */
const showRows = (collection = notes) => renderHook(() => useOptimisticRows(collection)).result

describe('optimistic writes', () => {
  it('success: the row shows at once as saving, then leaves for the screen’s own list', async () => {
    // Arrange
    const drawn: string[][] = []
    renderHook(() => drawn.push(useOptimisticRows(notes).map((row) => row.status)))

    // Act
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Assert
    await waitFor(() => expect(drawn.at(-1)).toEqual([]))
    expect(drawn).toContainEqual(['saving'])
    expect(list).toEqual([{ id: 'n1', text: 'Call the bank' }])
  })

  it('failure: the row stays in place as not saved, and nothing is stored', async () => {
    // Arrange
    failNextPost()

    // Act
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Assert
    expect(showRows().current).toMatchObject([{ id: 'n1', text: 'Call the bank', status: 'failed' }])
    expect(stored).toEqual([])
    expect(reasons).toEqual([expect.objectContaining({ status: 503 })])
  })

  it('retry sends the same Idempotency-Key, and the row ends up saved once', async () => {
    // Arrange
    failNextPost()
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Act
    await notes.retry('n1')

    // Assert
    expect(keysSeen).toHaveLength(2)
    expect(keysSeen[1]).toBe(keysSeen[0])
    expect(showRows().current).toEqual([])
    expect(stored).toHaveLength(1)
  })

  it('dismiss removes a failed row', async () => {
    // Arrange
    failNextPost()
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Act
    notes.dismiss('n1')

    // Assert
    expect(showRows().current).toEqual([])
  })

  it('offline: the write waits as saving, then sends when the browser is back online', async () => {
    // Arrange
    onlineManager.setOnline(false)
    const saved = notes.insert({ id: 'n1', text: 'Call the bank' })
    // TanStack Query holds the write back while offline; it is what resumes it later.
    await waitFor(() => expect(queryClient.getMutationCache().getAll()[0]?.state.isPaused).toBe(true))
    const whileOffline = showRows().current
    const sentWhileOffline = keysSeen.length

    // Act
    onlineManager.setOnline(true)
    await saved

    // Assert
    expect(whileOffline).toMatchObject([{ id: 'n1', status: 'saving' }])
    expect(sentWhileOffline).toBe(0)
    expect(showRows().current).toEqual([])
    expect(stored).toHaveLength(1)
  })

  it('a refusal is marked apart: sent again as it is, it would be turned down again', async () => {
    // Arrange
    failNextPost('invalid_request')

    // Act
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Assert
    expect(showRows().current).toMatchObject([{ id: 'n1', status: 'refused' }])
  })

  it('one whose first send is still running can be sent again, as nobody knows yet how that went', async () => {
    // Arrange
    failNextPost('idempotency_key_in_use')

    // Act
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Assert
    expect(showRows().current).toMatchObject([{ id: 'n1', status: 'failed' }])
  })

  it('failed rows are forgotten with the session or the demo data they came from', async () => {
    // Arrange
    failNextPost()
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Act
    forgetFailedWrites(queryClient)

    // Assert
    expect(showRows().current).toEqual([])
  })

  it('a failing row never leaves the list, not even for a moment', async () => {
    // Arrange
    failNextPost()
    const present: boolean[] = []
    renderHook(() => present.push(useOptimisticRows(notes).some((row) => row.id === 'n1')))

    // Act
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Assert
    await waitFor(() => expect(present.length).toBeGreaterThan(2))
    // Every time the screen drew after the first, before the row was added.
    expect(present.slice(present.indexOf(true)).every(Boolean)).toBe(true)
  })

  it('a saved row is never in neither place, not even for a moment', async () => {
    // Arrange
    const present: boolean[] = []
    renderHook(() => present.push([...useOptimisticRows(notes), ...list].some((row) => row.id === 'n1')))

    // Act
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Assert
    await waitFor(() => expect(present.length).toBeGreaterThan(2))
    // Every time the screen drew after the first, before the row was added.
    expect(present.slice(present.indexOf(true)).every(Boolean)).toBe(true)
  })

  it('a programming error is thrown, not shown as “Not saved”', async () => {
    // Arrange
    const broken = createOptimisticCollection<Note>({
      name: 'broken-notes',
      create: () => Promise.reject(new Error('A bug')),
      onNotSaved: (error) => reasons.push(error),
      queryClient,
    })

    // Act
    const inserted = broken.insert({ id: 'n1', text: 'Call the bank' })

    // Assert
    await expect(inserted).rejects.toThrow('A bug')
    expect(showRows(broken).current).toEqual([])
    expect(reasons).toEqual([])
  })
})

describe('reading rows on a screen', () => {
  it('useOptimisticRows shows a failed row and updates when it is dismissed', async () => {
    // Arrange
    failNextPost()
    const { result } = renderHook(() => useOptimisticRows(notes))
    await notes.insert({ id: 'n1', text: 'Call the bank' })
    await waitFor(() => expect(result.current.map((row) => row.status)).toEqual(['failed']))

    // Act
    notes.dismiss('n1')

    // Assert
    await waitFor(() => expect(result.current).toEqual([]))
  })
})
