import { onlineManager, type QueryClient } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import type { Endpoint } from '@/contract'
import { reset } from '@/server/store/db'
import { api, idempotent } from '@/server/http'
import { createOptimisticCollection, useOptimisticRows, type OptimisticCollection } from './optimistic-collection'
import { createQueryClient } from './query-client'

// A throwaway, test-only resource: notes on a server that remembers what it was sent.
const Note = z.object({ id: z.string(), text: z.string() })
type Note = z.infer<typeof Note>
const listNotes: Endpoint<Note[]> = {
  method: 'GET',
  path: '/__test/notes',
  summary: 'Test notes.',
  response: z.array(Note),
}
const createNote: Endpoint<Note, Note> = {
  method: 'POST',
  path: '/__test/notes',
  summary: 'Add a test note.',
  body: Note,
  response: Note,
}

let stored: Note[] = []
let keysSeen: string[] = []

const server = setupServer(
  http.get(api('/__test/notes'), () => HttpResponse.json(stored)),
  http.post(
    api('/__test/notes'),
    idempotent(async ({ request }) => {
      keysSeen.push(request.headers.get('Idempotency-Key') ?? 'missing')
      const note = (await request.json()) as Note
      stored.push(note)

      return HttpResponse.json(note, { status: 201 })
    }),
  ),
)

function failNextPost() {
  server.use(
    http.post(
      api('/__test/notes'),
      ({ request }) => {
        keysSeen.push(request.headers.get('Idempotency-Key') ?? 'missing')

        return HttpResponse.json({ title: 'Service unavailable', status: 503 }, { status: 503 })
      },
      { once: true },
    ),
  )
}

let notes: OptimisticCollection<Note>
let queryClient: QueryClient

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(async () => {
  // The mock server remembers every Idempotency-Key it has seen; start each test with none.
  reset()
  stored = []
  keysSeen = []
  queryClient = createQueryClient()
  // The app's QueryClientProvider does this; it is what resumes paused writes when the browser comes back online.
  queryClient.mount()
  notes = createOptimisticCollection<Note>({
    name: 'test-notes',
    list: listNotes,
    create: createNote,
    queryClient,
    order: (a, b) => a.text.localeCompare(b.text),
  })

  await notes.collection.preload()
})

afterEach(() => {
  server.resetHandlers()
  onlineManager.setOnline(true)
})

const statusOf = (id: string) => notes.rows().find((row) => row.id === id)?.status

describe('optimistic writes', () => {
  it('success: the row shows at once as saving, then as saved once the server has it', async () => {
    // Act
    const saved = notes.insert({ id: 'n1', text: 'Call the bank' })
    const statusWhileSending = statusOf('n1')
    await saved

    // Assert
    expect(statusWhileSending).toBe('saving')
    expect(statusOf('n1')).toBe('saved')
    expect(stored).toEqual([{ id: 'n1', text: 'Call the bank' }])
  })

  it('failure: the row stays in place as not saved, and nothing is stored', async () => {
    // Arrange
    failNextPost()

    // Act
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Assert
    expect(notes.rows()).toHaveLength(1)
    expect(notes.rows()[0]).toMatchObject({ id: 'n1', text: 'Call the bank', status: 'failed' })
    expect(stored).toEqual([])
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
    expect(statusOf('n1')).toBe('saved')
    expect(notes.rows()).toHaveLength(1)
    expect(stored).toHaveLength(1)
  })

  it('dismiss removes a failed row', async () => {
    // Arrange
    failNextPost()
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Act
    notes.dismiss('n1')

    // Assert
    expect(notes.rows()).toEqual([])
  })

  it('offline: the write waits as saving, then sends when the browser is back online', async () => {
    // Arrange
    onlineManager.setOnline(false)
    const saved = notes.insert({ id: 'n1', text: 'Call the bank' })
    // TanStack Query holds the write back while offline; it is what resumes it later.
    await waitFor(() => expect(queryClient.getMutationCache().getAll()[0]?.state.isPaused).toBe(true))
    const statusWhileOffline = statusOf('n1')
    const sentWhileOffline = keysSeen.length

    // Act
    onlineManager.setOnline(true)
    await saved

    // Assert
    expect(statusWhileOffline).toBe('saving')
    expect(sentWhileOffline).toBe(0)
    expect(statusOf('n1')).toBe('saved')
    expect(stored).toHaveLength(1)
  })

  it('a failed row keeps its place among the others', async () => {
    // Arrange
    await notes.insert({ id: 'a', text: 'A: pay rent' })
    failNextPost()
    await notes.insert({ id: 'b', text: 'B: pay supplier' })

    // Act
    await notes.insert({ id: 'c', text: 'C: pay tax' })

    // Assert
    expect(notes.rows().map((row) => `${row.id} ${row.status}`)).toEqual(['a saved', 'b failed', 'c saved'])
  })

  it('a failing row never leaves the list, not even for a moment', async () => {
    // Arrange
    failNextPost()
    const present: boolean[] = []
    const record = () => present.push(notes.rows().some((row) => row.id === 'n1'))
    notes.collection.subscribeChanges(record)
    notes.failed.subscribeChanges(record)

    // Act
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Assert
    expect(present.length).toBeGreaterThan(0)
    expect(present.every(Boolean)).toBe(true)
  })

  it('a saved row stays saved even if the list can’t be fetched again', async () => {
    // Arrange
    server.use(http.get(api('/__test/notes'), () => HttpResponse.json({ title: 'Down', status: 503 }, { status: 503 })))

    // Act
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Assert
    expect(statusOf('n1')).toBe('saved')
  })

  it('a programming error is thrown, not shown as “Not saved”', async () => {
    // Arrange
    await notes.insert({ id: 'n1', text: 'Call the bank' })

    // Act
    const duplicate = notes.insert({ id: 'n1', text: 'Same id again' })

    // Assert
    await expect(duplicate).rejects.toThrow()
    expect(notes.rows().filter((row) => row.status === 'failed')).toEqual([])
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
