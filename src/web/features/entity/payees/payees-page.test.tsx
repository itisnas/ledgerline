import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { ACME, ETA, MU, THETA, ZETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { watchDownload } from '@/test/watch-download'
import { apiClient } from '@/web/api/client'
import { EntityAccess } from '@/web/components/access'
import { PayeesPage } from './payees-page'
import type { PayeesSearch } from './payees-search'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

/** The page as its route shows it: the search in the address, changed by the page. */
function Payees({ entityId, initial }: { entityId: string; initial: PayeesSearch }) {
  const [search, setSearch] = useState(initial)

  return (
    <PayeesPage
      entityId={entityId}
      search={search}
      onSearch={(change) => setSearch((last) => ({ ...last, ...change }))}
    />
  )
}

function setup(entityId = ACME, initial: PayeesSearch = {}) {
  const { user, container } = renderApp(
    <EntityAccess entityId={entityId}>
      <Payees entityId={entityId} initial={initial} />
    </EntityAccess>,
  )

  /** The table's rows once they are the answer, not the placeholders while the page asks for new ones. */
  const payees = async () => {
    await screen.findByRole('table', { name: 'Payees' })
    await waitFor(() => expect(screen.queryByText('Loading payees…')).toBeNull())

    return tableRows(screen.getByRole('table', { name: 'Payees' }))
  }
  const names = async () => (await payees()).map(({ Name }) => Name)
  const nextPage = () => user.click(screen.getByRole('button', { name: 'Next page' }))

  const findSearch = () => screen.findByRole<HTMLInputElement>('searchbox', { name: 'Search payees' })
  const searchFor = async (text: string) => user.type(await findSearch(), text)
  const choose = async (filter: string, choice: string) => {
    await user.click(await screen.findByRole('button', { name: filter }))
    await user.click(await screen.findByRole('menuitemradio', { name: choice }))
  }
  const clearFilters = async () => user.click(await screen.findByRole('button', { name: 'Clear' }))
  const findExport = () => screen.findByRole<HTMLButtonElement>('button', { name: 'Export CSV' })
  const exportCsv = async () => {
    const button = await findExport()
    await waitFor(() => expect(button.disabled).toBe(false))
    await user.click(button)
  }

  return {
    user,
    container,
    payees,
    names,
    nextPage,
    findSearch,
    searchFor,
    choose,
    clearFilters,
    findExport,
    exportCsv,
  }
}

describe('the saved payees (canvas Payees)', () => {
  it('lists each payee by name: who they are, where their money goes and what they were paid', async () => {
    // Act
    const { payees } = setup()

    // Assert
    const rows = await payees()
    expect(rows).toHaveLength(12)
    expect(rows[0]).toEqual({
      Name: 'Al Noor Trading LLCBusiness',
      Country: 'United Arab Emirates',
      Currency: 'AED',
      'Bank details': 'AE07 ••••3456',
      'Last paid': '11/12/26',
      Payments: '1',
    })
    expect(rows.find(({ Name }) => Name.startsWith('Mei Lin'))).toEqual({
      Name: 'Mei LinIndividual',
      Country: 'China',
      Currency: 'CNY',
      'Bank details': '••••2207',
      'Last paid': '—',
      Payments: '0',
    })
    expect(screen.getByText('12 payees in 9 countries')).toBeTruthy()
    expect(screen.getByText('Showing 1–12 of 12')).toBeTruthy()
  })

  it('turns to the payees past the first page', async () => {
    // Arrange: one more payee than a page holds.
    const { items } = await apiClient.get(endpoints.entityPayees, undefined, { id: ACME })
    server.use(
      http.get(api(endpoints.entityPayees.path), ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'))

        return HttpResponse.json({ items: page === 2 ? items.slice(0, 1) : items, page, pageSize: 25, total: 26 })
      }),
    )
    const { payees, nextPage } = setup()
    await payees()

    // Act
    await nextPage()

    // Assert
    expect(await screen.findByText('Showing 26–26 of 26')).toBeTruthy()
    expect(await payees()).toHaveLength(1)
  })

  it('names the page and counts the payees while they load', async () => {
    // Arrange: the payees never arrive.
    server.use(http.get(api(endpoints.entityPayees.path), () => delay('infinite')))

    // Act
    setup()

    // Assert
    expect(await screen.findByRole('region', { name: 'Payees', busy: true })).toBeTruthy()
    expect(screen.getByText('12 payees in 9 countries')).toBeTruthy()
  })

  it.each([
    ['until it is built', ACME, 'Not available yet.'],
    ['to a viewer', ZETA, 'Your role (Viewer) can’t manage payees.'],
  ])('offers Add payee disabled %s', async (_who, entityId, reason) => {
    // Act
    setup(entityId)

    // Assert
    expect(await screen.findByRole('button', { name: 'Add payee', description: reason })).toBeTruthy()
  })
})

describe('the filters', () => {
  it('finds payees by name, starting from the first page', async () => {
    // Arrange
    const { names, searchFor } = setup(ACME, { page: 2 })
    await names()

    // Act
    await searchFor('corvo')

    // Assert
    expect(await screen.findByText('Showing 1–1 of 1')).toBeTruthy()
    expect(await names()).toEqual([expect.stringMatching(/^Corvo/)])
  })

  it('keeps the payees in one country, of those the entity pays to', async () => {
    // Arrange
    const { user, payees, choose } = setup()
    await user.click(await screen.findByRole('button', { name: 'All countries' }))
    const offered = (await screen.findAllByRole('menuitemradio')).map(({ textContent }) => textContent)
    await user.keyboard('{Escape}')

    // Act
    await choose('All countries', 'United Kingdom')

    // Assert: each country by name, once.
    expect(offered).toHaveLength(10)
    expect(offered.slice(0, 3)).toEqual(['All countries', 'Australia', 'China'])
    expect(await screen.findByText('Showing 1–4 of 4')).toBeTruthy()
    expect(new Set((await payees()).map(({ Country }) => Country))).toEqual(new Set(['United Kingdom']))
    expect(screen.getByRole('button', { name: 'Country: United Kingdom' })).toBeTruthy()
  })

  it('keeps the payees paid in one currency', async () => {
    // Arrange
    const { payees, choose } = setup()

    // Act
    await choose('All currencies', 'EUR · Euro')

    // Assert
    expect(await screen.findByText('Showing 1–3 of 3')).toBeTruthy()
    expect((await payees()).map(({ Currency }) => Currency)).toEqual(['EUR', 'EUR', 'EUR'])
  })

  it('says when no payee matches, and brings them all back once cleared', async () => {
    // Arrange
    const { container, names, findSearch, clearFilters } = setup(ACME, { q: 'nobody', country: 'GB', currency: 'GBP' })
    expect(await screen.findByText('No payees match')).toBeTruthy()
    expect(screen.getByText('No payees to show')).toBeTruthy()
    await expectNoAxeViolations(container)

    // Act
    await clearFilters()

    // Assert
    expect(await names()).toHaveLength(12)
    expect((await findSearch()).value).toBe('')
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
  })
})

describe('Export CSV', () => {
  it('saves every payee the filters leave, whichever page is shown', async () => {
    // Arrange
    const saved = watchDownload()
    const { exportCsv } = setup(ACME, { currency: 'AED', page: 2 })

    // Act
    await exportCsv()

    // Assert: the account masked, as in the table.
    const { name, rows } = await saved()
    expect(name).toBe('payees-2026-12-15.csv')
    expect(rows).toEqual([
      'Name,Type,Country,Currency,Bank details,Last paid,Payments',
      expect.stringMatching(/^Al Noor Trading LLC,Business,AE,AED,AE07 ••••3456,2026-12-11T.+Z,1$/),
    ])
  })

  it('has nothing to save when the filters leave nothing', async () => {
    // Act
    const { findExport } = setup(ACME, { q: 'nobody' })

    // Assert
    expect(await screen.findByText('No payees match')).toBeTruthy()
    expect((await findExport()).disabled).toBe(true)
  })

  it('says so when the payees can’t be fetched, and saves nothing', async () => {
    // Arrange
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click')
    onTestFinished(() => click.mockRestore())
    const { exportCsv, payees } = setup()
    await payees()
    server.use(http.get(api(endpoints.entityPayees.path), () => unavailable('Down')))

    // Act
    await exportCsv()

    // Assert
    expect(await screen.findByText('We couldn’t export the payees. Try again.')).toBeTruthy()
    expect(click).not.toHaveBeenCalled()
  })
})

describe('an entity with no payees', () => {
  it('offers the first one in place of the table', async () => {
    // Act
    const { container } = setup(THETA)

    // Assert
    expect(await screen.findByText('No payees yet')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add your first payee', description: 'Not available yet.' })).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
    await expectNoAxeViolations(container)
  })

  it('says an inactive entity saved none, with no way to add one', async () => {
    // Act
    setup(ETA)

    // Assert
    expect(await screen.findByText('No payees')).toBeTruthy()
    expect(screen.getByText('Eta Enterprises saved no payees while it was active.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Add/ })).toBeNull()
  })
})

describe('an entity in onboarding', () => {
  it('previews sample payees, without bank details, and says when payees can be added', async () => {
    // Act
    const { payees } = setup(MU)

    // Assert
    expect(await payees()).toEqual([
      expect.objectContaining({ Name: 'Freight forwarderSample', Country: 'United Kingdom', 'Bank details': '—' }),
      expect.objectContaining({ Name: 'Retailer in HamburgSample', Country: 'Germany', 'Bank details': '—' }),
      expect.objectContaining({ Name: 'Supplier in GuangzhouSample', Country: 'China', 'Bank details': '—' }),
    ])
    const page = within(screen.getByRole('region', { name: 'Payees' }))
    expect(page.getByText('Showing 3 sample payees')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add payee', description: /^Available once .+ is live$/ })).toBeTruthy()
  })

  it('shows the filters and the export, and says when they can be used', async () => {
    // Act
    const { findSearch } = setup(MU)

    // Assert
    expect((await findSearch()).readOnly).toBe(true)
    for (const name of ['All countries', 'All currencies', 'Export CSV']) {
      expect(screen.getByRole('button', { name, description: /^Available once .+ is live$/ })).toBeTruthy()
    }
  })
})
