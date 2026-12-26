import { QueryClientProvider, useMutation } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from '@/web/lib/toast'
import { afterEach, describe, expect, it } from 'vitest'
import { Toaster } from '@/web/components/toaster'
import { ApiError } from './client'
import { createQueryClient, retryDelay, shouldRetry, toastOnFailure } from './query-client'

afterEach(() => {
  cleanup()
  // Toasts live in one store for the whole file; each test starts with none.
  toast.dismiss()
})

function failing() {
  return Promise.reject(new Error('down'))
}

/** A button whose write always fails, declaring what to say when it does (or not). */
function Save({ failure }: { failure?: string }) {
  const save = useMutation({ mutationFn: failing, meta: failure ? toastOnFailure(failure) : undefined })

  return (
    <>
      <button type="button" onClick={() => save.mutate()}>
        Save
      </button>
      {save.isError && <p>Not saved</p>}
    </>
  )
}

function renderSave(failure?: string) {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <Save failure={failure} />
      <Toaster />
    </QueryClientProvider>,
  )
}

describe('query defaults', () => {
  it.each([
    ['a first 503', true, 0, new ApiError(503)],
    ['a third network failure', true, 2, new TypeError('Failed to fetch')],
    ['a fourth 503', false, 3, new ApiError(503)],
    ['a 404', false, 0, new ApiError(404)],
    ['a 429', false, 0, new ApiError(429)],
  ])('after %s, a GET is sent again: %s', (_failure, retries, retriesSoFar, error) => {
    // Act
    const retried = shouldRetry(retriesSoFar, error)

    // Assert
    expect(retried).toBe(retries)
  })

  it('backs off 1s, 2s, 4s, capped at 10s', () => {
    // Act
    const delays = [0, 1, 2, 3, 4].map(retryDelay)

    // Assert
    expect(delays).toEqual([1000, 2000, 4000, 8000, 10_000])
  })
})

describe('query client', () => {
  it('says a failed write failed, in the words the mutation declares', async () => {
    // Arrange
    renderSave('We couldn’t save. Try again.')

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    // Assert
    expect(await screen.findByText('We couldn’t save. Try again.')).toBeDefined()
  })

  it('leaves a write that declares nothing to say its own failure', async () => {
    // Arrange
    renderSave()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    // Assert
    expect(await screen.findByText('Not saved')).toBeDefined()
    expect(screen.queryByRole('listitem')).toBeNull()
  })
})
