import { screen, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { ACME, ETA, MU, THETA, ZETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { apiClient } from '@/web/api/client'
import { EntityAccess } from '@/web/components/access'
import { PayeesPage } from './payees-page'
import type { PayeesSearch } from './payees-search'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

/** The page as its route shows it: the search in the address, changed by the page. */
function Payees({ entityId }: { entityId: string }) {
  const [search, setSearch] = useState<PayeesSearch>({})

  return <PayeesPage entityId={entityId} search={search} onSearch={setSearch} />
}

function setup(entityId = ACME) {
  const { user, container } = renderApp(
    <EntityAccess entityId={entityId}>
      <Payees entityId={entityId} />
    </EntityAccess>,
  )

  const payees = async () => tableRows(await screen.findByRole('table', { name: 'Payees' }))
  const nextPage = () => user.click(screen.getByRole('button', { name: 'Next page' }))

  return { user, container, payees, nextPage }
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
    expect(screen.queryByRole('button')).toBeNull()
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
})
