import { QueryClientProvider, useMutation } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { afterEach, describe, expect, it } from 'vitest'
import { Toaster } from '@/web/components/toaster'
import { createQueryClient, toastOnFailure } from './query-client'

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
