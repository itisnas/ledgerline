import { screen, within } from '@testing-library/react'
import { delay, http } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { ACME, DELTA, ETA, THETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { EntityAccess } from '@/web/components/access'
import { PaymentsPage } from './payments-page'
import type { PaymentsSearch } from './payments-search'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

interface PaymentsProps {
  entityId: string
  initial: PaymentsSearch
}

/** The page as its route shows it: the search in the address, changed by the page. */
function Payments({ entityId, initial }: PaymentsProps) {
  const [search, setSearch] = useState(initial)

  return <PaymentsPage entityId={entityId} search={search} onSearch={setSearch} />
}

function setup(initial: PaymentsSearch = {}, entityId = ACME) {
  const { user, container } = renderApp(
    <EntityAccess entityId={entityId}>
      <Payments entityId={entityId} initial={initial} />
    </EntityAccess>,
  )

  const rowsOf = async (table: string) => tableRows(await screen.findByRole('table', { name: table }))
  const openTab = async (tab: string) => user.click(await screen.findByRole('tab', { name: tab }))
  const sortBy = async (column: string) => user.click(await screen.findByRole('button', { name: column }))
  const findBatchToggle = () => screen.findByRole('button', { name: 'Payments in BATCH-2207' })
  const toggleBatch = async () => user.click(await findBatchToggle())
  const batchRows = async () => (await rowsOf('All payments')).filter((row) => row.ID.startsWith('#'))

  return { user, container, rowsOf, openTab, sortBy, findBatchToggle, toggleBatch, batchRows }
}

describe('Payments (canvas Payments)', () => {
  it('lists every payment, the newest first, twenty-five to a page', async () => {
    // Act
    const { container, rowsOf } = setup()

    // Assert
    const rows = await rowsOf('All payments')
    expect(rows).toHaveLength(25)
    expect(rows[0]).toEqual({
      ID: 'PAY-10482',
      Payee: 'Northwind Traders Ltd',
      'IBAN or account': 'GB33 NRTH…2398 76',
      Amount: '12,500.00GBP',
      Address: 'ManchesterUK',
      'From → To': 'VendorsGBP → GBP',
      Reference: 'NW-2291',
      Status: 'Awaiting approval',
      Created: '14/12/2608:22',
    })
    expect(rows.slice(1, 5).map((row) => row.ID)).toEqual(['PAY-10481', 'PAY-10480', 'PAY-10479', 'BATCH-2207'])
    expect(screen.getByText('Showing 1–25 of 26 · BATCH-2207 counts as one item')).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it('sums a bulk batch up in one row, each currency it pays in apart', async () => {
    // Act
    const { rowsOf } = setup()

    // Assert
    const batch = (await rowsOf('All payments')).find((row) => row.ID === 'BATCH-2207')
    expect(batch).toEqual({
      ID: 'BATCH-2207',
      Payee: '22 paymentsBulk batch · Sara Okafor',
      'IBAN or account': '—',
      Amount: '48,920.00GBP+ 6,300.00 EUR · 2,840.00 USD',
      Address: '12 payees',
      'From → To': 'Vendors3 currencies',
      Reference: 'DEC-SUPPLIERS',
      Status: 'Awaiting approval',
      Created: '13/12/2612:30',
    })
  })

  it('keeps a batch closed until it is opened', async () => {
    // Act
    const { findBatchToggle, batchRows } = setup()

    // Assert
    expect((await findBatchToggle()).getAttribute('aria-expanded')).toBe('false')
    expect(await batchRows()).toEqual([])
  })

  it('opens a batch to its first three payments, right under it', async () => {
    // Arrange
    const { container, rowsOf, findBatchToggle, toggleBatch } = setup()

    // Act
    await toggleBatch()

    // Assert
    expect((await findBatchToggle()).getAttribute('aria-expanded')).toBe('true')
    const rows = await rowsOf('All payments')
    const batch = rows.findIndex((row) => row.ID === 'BATCH-2207')
    expect(rows.slice(batch + 1, batch + 6).map((row) => row.ID)).toEqual(['#01', '#02', '#03', '', 'PAY-10478'])
    expect(rows[batch + 3]).toEqual({
      ID: '#03',
      Payee: 'Viera Atelier SL',
      'IBAN or account': 'ES91 2100…1332',
      Amount: '2,150.00EUR',
      Address: 'ValenciaES',
      'From → To': 'VendorsEUR → EUR',
      Reference: 'VA-0931',
      Status: 'In batch',
      Created: '',
    })
    expect(screen.getByText('Showing 1–25 of 26 · BATCH-2207 counts as one item')).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it('shows all of a batch’s payments, and moves to what closes them', async () => {
    // Arrange
    const { user, findBatchToggle, toggleBatch, batchRows } = setup()
    await toggleBatch()

    // Act
    await user.click(screen.getByRole('button', { name: 'Show all 22 payments' }))

    // Assert
    const rows = await batchRows()
    expect(rows).toHaveLength(22)
    expect(rows[21]).toMatchObject({ ID: '#22', Payee: 'Wren & Dale' })
    expect(screen.queryByRole('button', { name: 'Show all 22 payments' })).toBeNull()
    expect(document.activeElement).toBe(await findBatchToggle())
  })

  it('closes a batch again', async () => {
    // Arrange
    const { toggleBatch, batchRows } = setup()
    await toggleBatch()

    // Act
    await toggleBatch()

    // Assert
    expect(await batchRows()).toEqual([])
  })

  it('opens a batch to its first three again, after showing all and closing', async () => {
    // Arrange
    const { user, toggleBatch, batchRows } = setup()
    await toggleBatch()
    await user.click(screen.getByRole('button', { name: 'Show all 22 payments' }))
    await toggleBatch()

    // Act
    await toggleBatch()

    // Assert
    expect(await batchRows()).toHaveLength(3)
  })

  it('keeps a batch’s payments under it when the table is sorted', async () => {
    // Arrange
    const { rowsOf, sortBy, toggleBatch } = setup()
    await toggleBatch()

    // Act
    await sortBy('Amount')

    // Assert
    const rows = await rowsOf('All payments')
    expect(rows.slice(0, 4).map((row) => row.ID)).toEqual(['BATCH-2207', '#01', '#02', '#03'])
  })

  it('counts what each tab holds', async () => {
    // Act
    setup()

    // Assert
    const tabs = await screen.findAllByRole('tab')
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'All 26',
      'Awaiting approval 5',
      'Scheduled 2',
      'Drafts 2',
      'Failed 3',
    ])
  })

  it('shows only a tab’s own payments', async () => {
    // Arrange
    const { openTab, rowsOf } = setup()

    // Act
    await openTab('Scheduled 2')

    // Assert
    expect((await rowsOf('Scheduled')).map((row) => row.Status)).toEqual([
      'Scheduledfor 31/12/26',
      'Scheduledfor 28/12/26',
    ])
    expect(screen.getByText('Showing 1–2 of 2')).toBeTruthy()
  })

  it('turns to the next page', async () => {
    // Arrange
    const { user, rowsOf } = setup()
    await rowsOf('All payments')

    // Act
    await user.click(screen.getByRole('button', { name: 'Next page' }))

    // Assert
    expect((await rowsOf('All payments')).map((row) => row.ID)).toEqual(['PAY-10458'])
    expect(screen.getByText('Showing 26–26 of 26 · BATCH-2207 counts as one item')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Page 2', current: 'page' })).toBeTruthy()
  })

  it('goes straight to a page by its number', async () => {
    // Arrange
    const { user, rowsOf } = setup({ page: 2 })
    await rowsOf('All payments')

    // Act
    await user.click(screen.getByRole('button', { name: 'Page 1' }))

    // Assert
    expect(await rowsOf('All payments')).toHaveLength(25)
  })

  it('sorts every payment by amount, not only the page', async () => {
    // Arrange
    const { rowsOf, sortBy } = setup()
    await rowsOf('All payments')

    // Act
    await sortBy('Amount')

    // Assert
    expect((await rowsOf('All payments'))[0].Amount).toMatch(/^48,920\.00GBP/)
  })

  it('says when a tab has nothing in it', async () => {
    // Act
    setup({ tab: 'scheduled' }, DELTA)

    // Assert
    expect(await screen.findByText('Nothing scheduled')).toBeTruthy()
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })

  it('says that filters and export are on their way, and links to making a payment', async () => {
    // Act
    setup()

    // Assert
    for (const name of ['Export CSV', 'Filters']) {
      expect(await screen.findByRole('button', { name, description: /are coming soon\.$/ })).toBeTruthy()
    }
    expect(screen.getByRole('link', { name: 'New payment' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Bulk upload' })).toBeTruthy()
  })

  it('while the payments load, marks their panel busy, the tabs already counted', async () => {
    // Arrange: the payments never arrive.
    server.use(http.get(api(endpoints.entityPayments.path), () => delay('infinite')))

    // Act
    setup()

    // Assert
    expect(await screen.findByRole('region', { name: 'All payments', busy: true })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'All 26' })).toBeTruthy()
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })

  it('keeps a failure to the panel, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityPayments.path), () => unavailable('Down')))
    const { user, rowsOf } = setup()
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('We couldn’t load the payments.Retry')
    server.resetHandlers()

    // Act
    await user.click(within(alert).getByRole('button', { name: 'Retry' }))

    // Assert
    expect(await rowsOf('All payments')).toHaveLength(25)
  })
})

describe('an entity with no payments (canvas PaymentsEmpty)', () => {
  it('offers the first payment in place of the table', async () => {
    // Act
    const { container } = setup({}, THETA)

    // Assert
    expect(await screen.findByText('No payments yet')).toBeTruthy()
    expect(
      screen.getByText('Payments you send from Theta Group appear here, with their status and who approved them.'),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Make your first payment' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Upload a bulk file' })).toBeTruthy()
    expect(screen.queryByRole('tab')).toBeNull()
    await expectNoAxeViolations(container)
  })

  it('says an inactive entity made none, with no way to make one', async () => {
    // Act
    setup({}, ETA)

    // Assert
    expect(await screen.findByText('No payments')).toBeTruthy()
    expect(screen.getByText('Eta Enterprises made no payments while it was active.')).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
  })
})
