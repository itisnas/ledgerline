import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { use, useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Panel } from './panel'

// These tests are about the time a skeleton stays.
vi.unmock('@/web/lib/pending-views')

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] }))
afterEach(() => {
  history.replaceState(null, '', '/')
})

const panel = (children: React.ReactNode, props: Partial<React.ComponentProps<typeof Panel>> = {}) => (
  <Panel label="Payments" skeleton={<span>skeleton</span>} {...props}>
    {children}
  </Panel>
)
const renderPanel = (children: React.ReactNode) => render(panel(children))

test('data already there: content at once, never a skeleton', () => {
  // Act
  renderPanel(<span>content</span>)

  // Assert
  expect(screen.getByText('content')).toBeDefined()
  expect(screen.queryByText('skeleton')).toBeNull()
  expect(screen.getByRole('region', { name: 'Payments' }).getAttribute('aria-busy')).toBe('false')
})

/** A panel whose data arrives when `resolve` is called, already showing its skeleton. */
async function renderWaitingPanel() {
  let resolve!: () => void
  const p = new Promise<void>((r) => (resolve = r))
  function Slow() {
    use(p)

    return <span>content</span>
  }

  await act(async () => {
    renderPanel(<Slow />)
  })

  return { resolve }
}

test('while its data is on the way, shows the skeleton and is marked busy', async () => {
  // Act
  await renderWaitingPanel()

  // Assert
  expect(screen.getByText('skeleton')).toBeDefined()
  expect(screen.getByRole('region', { name: 'Payments' }).getAttribute('aria-busy')).toBe('true')
})

test('a shown skeleton stays when data comes within 300ms', async () => {
  // Arrange
  const { resolve } = await renderWaitingPanel()

  // Act
  await act(async () => {
    await vi.advanceTimersByTimeAsync(50)
    resolve()
  })

  // Assert
  expect(screen.getByText('skeleton')).toBeDefined()
  expect(screen.queryByText('content')).toBeNull()
})

test('once the skeleton has shown for 300ms, the content takes its place', async () => {
  // Arrange
  const { resolve } = await renderWaitingPanel()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(50)
    resolve()
  })

  // Act
  await act(() => vi.advanceTimersByTimeAsync(260))

  // Assert
  expect(screen.getByText('content')).toBeDefined()
  expect(screen.getByRole('region', { name: 'Payments' }).getAttribute('aria-busy')).toBe('false')
})

/** A panel whose first render fails and whose next, after Retry, doesn’t; React's report of the failure is silenced. */
function renderFailingPanel() {
  vi.useRealTimers() // nothing here waits on time, and user-event needs a real clock
  vi.spyOn(console, 'error').mockImplementation(() => {})
  function Demo() {
    const [attempt, setAttempt] = useState(0)
    function Child(): React.ReactNode {
      if (attempt === 0) throw new Error('boom')

      return <span>content</span>
    }

    return panel(<Child />, { what: 'payments', onRetry: () => setAttempt(1) })
  }

  render(<Demo />)
}

test('errors stay in the frame', () => {
  // Act
  renderFailingPanel()

  // Assert
  expect(screen.getByRole('alert').textContent).toContain('We couldn’t load payments.')
  expect(screen.getByRole('region', { name: 'Payments' }).getAttribute('aria-busy')).toBe('false')
})

test('Retry renders again', async () => {
  // Arrange
  renderFailingPanel()

  // Act
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

  // Assert
  expect(screen.getByText('content')).toBeDefined()
})

test('?state=loading shows every panel in its loading state, for checking skeletons', () => {
  // Arrange
  history.replaceState(null, '', '?state=loading')

  // Act
  renderPanel(<span>content</span>)

  // Assert
  expect(screen.getByRole('region', { name: 'Payments' }).getAttribute('aria-busy')).toBe('true')
  expect(screen.queryByText('content')).toBeNull()
})
