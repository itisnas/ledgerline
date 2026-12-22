import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { use, useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Panel } from './panel'

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  history.replaceState(null, '', '/')
})

const panel = (children: React.ReactNode, props: Partial<React.ComponentProps<typeof Panel>> = {}) => (
  <Panel label="Payments" skeleton={<span>skeleton</span>} {...props}>
    {children}
  </Panel>
)
const renderPanel = (children: React.ReactNode) => render(panel(children))

test('data already there: content at once, never a skeleton', () => {
  renderPanel(<span>content</span>)
  expect(screen.getByText('content')).toBeDefined()
  expect(screen.queryByText('skeleton')).toBeNull()
  expect(screen.getByRole('region', { name: 'Payments' }).getAttribute('aria-busy')).toBe('false')
})

test('a shown skeleton stays at least 300ms, even when data comes sooner', async () => {
  let resolve!: () => void
  const p = new Promise<void>((r) => (resolve = r))
  function Slow() {
    use(p)

    return <span>content</span>
  }

  await act(async () => {
    renderPanel(<Slow />)
  })

  expect(screen.getByText('skeleton')).toBeDefined()

  await act(async () => {
    await vi.advanceTimersByTimeAsync(50)
    resolve()
  })

  expect(screen.getByText('skeleton')).toBeDefined() // 50ms in: still held

  await act(() => vi.advanceTimersByTimeAsync(260))
  expect(screen.getByText('content')).toBeDefined()
  expect(screen.getByRole('region', { name: 'Payments' }).getAttribute('aria-busy')).toBe('false')
})

test('errors stay in the frame, and Retry renders again', async () => {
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
  expect(screen.getByRole('alert').textContent).toContain('We couldn’t load payments.')
  expect(screen.getByRole('region', { name: 'Payments' }).getAttribute('aria-busy')).toBe('false')
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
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
