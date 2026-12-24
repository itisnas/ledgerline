import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { setupServer } from 'msw/node'
import { useState } from 'react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { withinDays } from '@/domain/compliance/queue'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { allAudit } from '@/server/store/audit'
import { reset } from '@/server/store/db'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { AuditPage } from './audit-page'
import type { AuditSearch } from './audit-search'

const HOUR_MS = 60 * 60 * 1000

const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(async () => {
  reset()
  await signInAs(DEMO_EMAIL.nadia)
})

/** The page as its route shows it: the search in the address, changed by the page. */
function Audit({ initial }: { initial: AuditSearch }) {
  const [search, setSearch] = useState(initial)

  return <AuditPage search={search} onSearch={setSearch} />
}

const renderAudit = (initial: AuditSearch = {}) => renderApp(<Audit initial={initial} />)

const table = () => screen.findByRole('table', { name: 'Audit log' })

const rows = async () =>
  within(await table())
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    )

const filters = () => within(screen.getByRole('group', { name: 'Filters' }))

/** What the seeded log holds in the last 30 days, the page's opening view. */
const lastMonth = () => allAudit().filter((entry) => withinDays(entry.at, 30, new Date()))

describe('Audit log (canvas CmpAudit)', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderAudit()
    await table()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('opens on the last 30 days, newest first, ten to a page', async () => {
    // Arrange
    // The test clock starts exactly 30 days after a seeded entry; an hour on, the entry is clearly out of the window.
    vi.setSystemTime(Date.now() + HOUR_MS)

    // Act
    renderAudit()

    // Assert
    const shown = await rows()
    const [newest] = lastMonth()
    expect(shown).toHaveLength(10)
    expect(shown[0]).toEqual([
      expect.any(String),
      expect.stringContaining(newest.by),
      newest.action,
      newest.entityName,
      newest.detail,
    ])
    expect(screen.getByText(`1–10 of ${lastMonth().length} entries`)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Previous' }).hasAttribute('disabled')).toBe(true)
  })

  it('pages on with Next, and back with Previous', async () => {
    // Arrange
    renderAudit()
    await table()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    // Assert
    expect(await screen.findByText(`11–20 of ${lastMonth().length} entries`)).toBeTruthy()
    expect((await rows())[0][4]).toBe(lastMonth()[10].detail)
    expect(screen.getByRole('button', { name: 'Previous' }).hasAttribute('disabled')).toBe(false)
  })

  it('finds entries by application or detail', async () => {
    // Arrange
    renderAudit()
    await table()

    // Act
    await userEvent.type(
      filters().getByRole('searchbox', { name: 'Search by application or detail' }),
      'monthly volume',
    )

    // Assert
    const shown = await rows()
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.every((row) => /monthly volume/i.test(`${row[3]} ${row[4]}`))).toBe(true)
  })

  it('narrows to one action', async () => {
    // Arrange
    renderAudit()
    await table()

    // Act
    await userEvent.click(filters().getByRole('button', { name: 'Action: all' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Claimed' }))

    // Assert
    const shown = await rows()
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.every((row) => row[2] === 'Claimed')).toBe(true)
  })

  it('narrows to one person', async () => {
    // Arrange
    renderAudit()
    await table()

    // Act
    await userEvent.click(filters().getByRole('button', { name: 'Who: anyone' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Owen Price' }))

    // Assert
    const shown = await rows()
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.every((row) => row[1]?.includes('Owen Price'))).toBe(true)
  })

  it('shows the last page when its address asks for one past the end', async () => {
    // Act
    renderAudit({ action: 'Rejected', within: 'all', page: 99 })

    // Assert
    expect(await screen.findByText('1–3 of 3 entries')).toBeTruthy()
    expect(await rows()).toHaveLength(3)
  })

  it('while loading, the log is marked busy', async () => {
    // Arrange: the log never arrives.
    server.use(http.get(api(endpoints.complianceAudit.path), () => delay('infinite')))

    // Act
    renderAudit()

    // Assert
    const panel = await screen.findByRole('region', { name: 'Audit log' })
    expect(panel.getAttribute('aria-busy')).toBe('true')
  })

  it('looks further back when asked', async () => {
    // Arrange
    renderAudit()
    await table()

    // Act
    await userEvent.click(filters().getByRole('button', { name: 'Last 30 days' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'All time' }))

    // Assert
    expect(await screen.findByText(`1–10 of ${allAudit().length} entries`)).toBeTruthy()
  })

  it('says so when nothing matches', async () => {
    // Act
    renderAudit({ q: 'nothing like this' })

    // Assert
    expect(await screen.findByText('No entries match.')).toBeTruthy()
    expect(screen.getByText('No entries')).toBeTruthy()
  })

  it('says it couldn’t load the log, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.complianceAudit.path), () => unavailable('Down')))

    // Act
    renderAudit()

    // Assert
    expect((await screen.findByRole('alert')).textContent).toMatch(/^We couldn’t load the audit log\.Retry$/)
  })
})
