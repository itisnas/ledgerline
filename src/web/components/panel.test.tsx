import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { use, type ComponentProps, type ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { signal } from '@/test/signal'
import { useToggle } from '@/web/lib/use-toggle'
import { Panel } from './panel'

// These tests are about the time a skeleton stays.
vi.unmock('@/web/lib/pending-views')

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] }))
afterEach(() => {
  history.replaceState(null, '', '/')
})

const PaymentsPanel = ({ children, ...props }: Partial<ComponentProps<typeof Panel>>) => (
  <Panel label="Payments" skeleton={<span>skeleton</span>} {...props}>
    {children}
  </Panel>
)

/** Content that waits for its data. */
function Slow({ data }: { data: Promise<void> }) {
  use(data)

  return <span>content</span>
}

const SlowPanel = ({ data }: { data: Promise<void> }) => (
  <PaymentsPanel>
    <Slow data={data} />
  </PaymentsPanel>
)

function Failing({ failed }: { failed: boolean }) {
  if (failed) throw new Error('boom')

  return <span>content</span>
}

/** A panel whose first render fails and whose next, after Retry, doesn’t. */
function FailsOncePanel() {
  const [failed, failure] = useToggle(true)

  return (
    <PaymentsPanel what="payments" onRetry={failure.off}>
      <Failing failed={failed} />
    </PaymentsPanel>
  )
}

async function setup(panel: ReactNode) {
  const user = userEvent.setup()
  await act(async () => {
    render(panel)
  })

  const busy = () => screen.getByRole('region', { name: 'Payments' }).getAttribute('aria-busy')

  return { user, busy }
}

/** React's report of a failure is silenced. Nothing here waits on time, and user-event needs a real clock. */
function expectFailure() {
  vi.useRealTimers()
  vi.spyOn(console, 'error').mockImplementation(() => {})
}

test('data already there: content at once, never a skeleton', async () => {
  // Act
  const { busy } = await setup(<PaymentsPanel>content</PaymentsPanel>)

  // Assert
  expect(screen.getByText('content')).toBeDefined()
  expect(screen.queryByText('skeleton')).toBeNull()
  expect(busy()).toBe('false')
})

test('while its data is on the way, shows the skeleton and is marked busy', async () => {
  // Arrange
  const data = signal()

  // Act
  const { busy } = await setup(<SlowPanel data={data.promise} />)

  // Assert
  expect(screen.getByText('skeleton')).toBeDefined()
  expect(busy()).toBe('true')
})

test('a shown skeleton stays when data comes within 300ms', async () => {
  // Arrange
  const data = signal()
  await setup(<SlowPanel data={data.promise} />)

  // Act
  await act(async () => {
    await vi.advanceTimersByTimeAsync(50)
    data.resolve()
  })

  // Assert
  expect(screen.getByText('skeleton')).toBeDefined()
  expect(screen.queryByText('content')).toBeNull()
})

test('once the skeleton has shown for 300ms, the content takes its place', async () => {
  // Arrange
  const data = signal()
  const { busy } = await setup(<SlowPanel data={data.promise} />)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(50)
    data.resolve()
  })

  // Act
  await act(() => vi.advanceTimersByTimeAsync(260))

  // Assert
  expect(screen.getByText('content')).toBeDefined()
  expect(busy()).toBe('false')
})

test('errors stay in the frame', async () => {
  // Arrange
  expectFailure()

  // Act
  const { busy } = await setup(<FailsOncePanel />)

  // Assert
  expect(screen.getByRole('alert').textContent).toContain('We couldn’t load payments.')
  expect(busy()).toBe('false')
})

test('Retry renders again', async () => {
  // Arrange
  expectFailure()
  const { user } = await setup(<FailsOncePanel />)

  // Act
  await user.click(screen.getByRole('button', { name: 'Retry' }))

  // Assert
  expect(screen.getByText('content')).toBeDefined()
})

test('?state=loading shows every panel in its loading state, for checking skeletons', async () => {
  // Arrange
  history.replaceState(null, '', '?state=loading')

  // Act
  const { busy } = await setup(<PaymentsPanel>content</PaymentsPanel>)

  // Assert
  expect(busy()).toBe('true')
  expect(screen.queryByText('content')).toBeNull()
})
