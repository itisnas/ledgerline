import { screen, within } from '@testing-library/react'
import { delay, http } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { withinDays } from '@/domain/compliance/queue'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { allAudit } from '@/server/store/audit'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { AuditPage } from './audit-page'
import type { AuditSearch } from './audit-search'

const HOUR_MS = 60 * 60 * 1000

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

/** The page as its route shows it: the search in the address, changed by the page. */
function Audit({ initial }: { initial: AuditSearch }) {
  const [search, setSearch] = useState(initial)

  return <AuditPage search={search} onSearch={setSearch} />
}

/** What the seeded log holds in the last 30 days, the page's opening view. */
const lastMonth = () => allAudit().filter((entry) => withinDays(entry.at, 30, new Date()))

function setup(initial: AuditSearch = {}) {
  const { user, container } = renderApp(<Audit initial={initial} />)

  const table = () => screen.findByRole('table', { name: 'Audit log' })
  const rows = async () => tableRows(await table())
  const filters = () => within(screen.getByRole('group', { name: 'Filters' }))
  const choose = async (filter: string, option: string) => {
    await user.click(filters().getByRole('button', { name: filter }))
    await user.click(await screen.findByRole('menuitemradio', { name: option }))
  }

  return { user, container, table, rows, filters, choose }
}

describe('Audit log (canvas CmpAudit)', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container, table } = setup()
    await table()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('opens on the last 30 days, newest first, ten to a page', async () => {
    // Arrange
    // The test clock starts exactly 30 days after a seeded entry; an hour on, the entry is clearly out of the window.
    vi.setSystemTime(Date.now() + HOUR_MS)

    // Act
    const { rows } = setup()

    // Assert
    const shown = await rows()
    const [newest] = lastMonth()
    expect(shown).toHaveLength(10)
    expect(shown[0]).toEqual({
      When: expect.any(String),
      Who: expect.stringContaining(newest.by),
      Action: newest.action,
      Application: newest.entityName,
      Detail: newest.detail,
    })
    expect(screen.getByText(`1–10 of ${lastMonth().length} entries`)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Previous' }).hasAttribute('disabled')).toBe(true)
  })

  it('pages on with Next, and back with Previous', async () => {
    // Arrange
    const { user, table, rows } = setup()
    await table()

    // Act
    await user.click(screen.getByRole('button', { name: 'Next' }))

    // Assert
    expect(await screen.findByText(`11–20 of ${lastMonth().length} entries`)).toBeTruthy()
    expect((await rows())[0].Detail).toBe(lastMonth()[10].detail)
    expect(screen.getByRole('button', { name: 'Previous' }).hasAttribute('disabled')).toBe(false)
  })

  it('finds entries by application or detail', async () => {
    // Arrange
    const { user, table, rows, filters } = setup()
    await table()

    // Act
    await user.type(filters().getByRole('searchbox', { name: 'Search by application or detail' }), 'monthly volume')

    // Assert
    const shown = await rows()
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.every((row) => /monthly volume/i.test(`${row.Application} ${row.Detail}`))).toBe(true)
  })

  it('narrows to one action', async () => {
    // Arrange
    const { table, rows, choose } = setup()
    await table()

    // Act
    await choose('Action: all', 'Claimed')

    // Assert
    const shown = await rows()
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.every((row) => row.Action === 'Claimed')).toBe(true)
  })

  it('narrows to one person', async () => {
    // Arrange
    const { table, rows, choose } = setup()
    await table()

    // Act
    await choose('Who: anyone', 'Owen Price')

    // Assert
    const shown = await rows()
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.every((row) => row.Who.includes('Owen Price'))).toBe(true)
  })

  it('shows the last page when its address asks for one past the end', async () => {
    // Act
    const { rows } = setup({ action: 'Rejected', within: 'all', page: 99 })

    // Assert
    expect(await screen.findByText('1–3 of 3 entries')).toBeTruthy()
    expect(await rows()).toHaveLength(3)
  })

  it('while loading, the log is marked busy', async () => {
    // Arrange: the log never arrives.
    server.use(http.get(api(endpoints.complianceAudit.path), () => delay('infinite')))

    // Act
    setup()

    // Assert
    const panel = await screen.findByRole('region', { name: 'Audit log' })
    expect(panel.getAttribute('aria-busy')).toBe('true')
  })

  it('looks further back when asked', async () => {
    // Arrange
    const { table, choose } = setup()
    await table()

    // Act
    await choose('Last 30 days', 'All time')

    // Assert
    expect(await screen.findByText(`1–10 of ${allAudit().length} entries`)).toBeTruthy()
  })

  it('says so when nothing matches', async () => {
    // Act
    setup({ q: 'nothing like this' })

    // Assert
    expect(await screen.findByText('No entries match.')).toBeTruthy()
    expect(screen.getByText('No entries')).toBeTruthy()
  })

  it('says it couldn’t load the log, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.complianceAudit.path), () => unavailable('Down')))

    // Act
    setup()

    // Assert
    expect((await screen.findByRole('alert')).textContent).toMatch(/^We couldn’t load the audit log\.Retry$/)
  })
})
