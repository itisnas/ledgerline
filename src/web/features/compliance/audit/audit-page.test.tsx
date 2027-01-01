import { screen, waitFor, within } from '@testing-library/react'
import { delay, http } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { matchingEntries } from '@/domain/compliance/audit-log'
import { ukDayBefore } from '@/domain/uk-day'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { allAudit } from '@/server/store/audit'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { watchDownload } from '@/test/watch-download'
import { AuditPage } from './audit-page'
import type { AuditSearch } from './audit-search'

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
const lastMonth = () => matchingEntries(allAudit(), { from: ukDayBefore(new Date(), 30) })

function setup(initial: AuditSearch = {}) {
  const { user } = renderApp(<Audit initial={initial} />)

  const table = () => screen.findByRole('table', { name: 'Audit log' })
  /** The rows once they are the answer, not the placeholders while the page asks for new ones. */
  const rows = async () => {
    await table()
    await waitFor(() => expect(screen.queryByText('Loading entries…')).toBeNull())

    return tableRows(await table())
  }
  const filters = () => within(screen.getByRole('group', { name: 'Filters' }))
  const choose = async (filter: string, option: string) => {
    await user.click(filters().getByRole('button', { name: filter }))
    await user.click(await screen.findByRole('menuitemradio', { name: option }))
  }

  return { user, table, rows, filters, choose }
}

describe('Audit log (canvas CmpAudit)', () => {
  it('opens on the last 30 days, newest first, ten to a page', async () => {
    // Act
    const { rows } = setup()

    // Assert
    const shown = await rows()
    const [newest] = lastMonth()
    expect(shown).toHaveLength(10)
    expect(shown[0]).toEqual({
      When: expect.any(String),
      Who: expect.stringContaining(newest.by.name),
      Action: 'Client resubmitted',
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

  it('empties its rows at once for the next page, its headings and page buttons staying', async () => {
    // Arrange: the next page never arrives.
    const { user, rows } = setup()
    await rows()
    server.use(http.get(api(endpoints.complianceAudit.path), () => delay('infinite')))

    // Act
    await user.click(screen.getByRole('button', { name: 'Next' }))

    // Assert
    expect(tableRows(screen.getByRole('table', { name: 'Audit log' }))).toEqual([])
    expect(screen.getByText('Loading entries…')).toBeTruthy()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Previous' }).disabled).toBe(false)
  })

  it('starts from the oldest of every entry, not only the page, once When is pressed', async () => {
    // Arrange
    const { user, rows } = setup()
    await rows()

    // Act
    await user.click(screen.getByRole('button', { name: 'When' }))

    // Assert
    expect((await rows())[0].Detail).toBe(lastMonth().at(-1)?.detail)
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

  it('ignores a name in an old link, rather than hide every entry', async () => {
    // Act
    const { filters } = setup({ who: 'Owen Price' })

    // Assert
    expect(await screen.findByText(`1–10 of ${lastMonth().length} entries`)).toBeTruthy()
    expect(filters().getByRole('button', { name: 'Who: anyone' })).toBeTruthy()
  })

  it('shows the last page when its address asks for one past the end', async () => {
    // Act
    const { rows } = setup({ action: 'rejected', within: 'all', page: 99 })

    // Assert
    expect(await screen.findByText('1–3 of 3 entries')).toBeTruthy()
    expect(await rows()).toHaveLength(3)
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

  it('exports every entry the filters leave, not only the page shown', async () => {
    // Arrange
    const saved = watchDownload()
    const { user, rows } = setup()
    await rows()

    // Act
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

    // Assert
    const { name, rows: lines } = await saved()
    expect(name).toBe('ledgerline-audit-log.csv')
    expect(lines).toHaveLength(lastMonth().length + 1)
    expect(lines[0]).toBe('When,Who,Action,Application,Detail')
  })

  it('says so when nothing matches', async () => {
    // Act
    setup({ q: 'nothing like this' })

    // Assert
    expect(await screen.findByText('No entries match.')).toBeTruthy()
    expect(screen.getByText('No entries')).toBeTruthy()
  })

  it('leaves the way back open when the next page can’t be loaded', async () => {
    // Arrange
    const { user, rows } = setup()
    const firstPage = await rows()
    server.use(http.get(api(endpoints.complianceAudit.path), () => unavailable('Down')))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByRole('alert')

    // Act
    await user.click(screen.getByRole('button', { name: 'Previous' }))

    // Assert: the first page is still here from before.
    expect(await rows()).toEqual(firstPage)
  })

  it('says so when the export fails, and saves nothing', async () => {
    // Arrange
    const { user, rows } = setup()
    await rows()
    server.use(http.get(api(endpoints.complianceAudit.path), () => unavailable('Down')))

    // Act
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

    // Assert
    expect(await screen.findByText('We couldn’t export the audit log. Try again.')).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Export CSV' })).toBeTruthy()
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
