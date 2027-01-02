import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME, DELTA, ETA, THETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { watchDownload } from '@/test/watch-download'
import { apiClient } from '@/web/api/client'
import { EntityAccess } from '@/web/components/access'
import { PaymentsPage } from './payments-page'
import { PaymentsSearch } from './payments-search'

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
  const [search, setSearch] = useState(() => PaymentsSearch.parse(initial))

  return (
    <PaymentsPage
      entityId={entityId}
      search={search}
      onSearch={(change) => setSearch((last) => ({ ...last, ...change }))}
    />
  )
}

function setup(initial: PaymentsSearch = {}, entityId = ACME) {
  const { user, container } = renderApp(
    <EntityAccess entityId={entityId}>
      <Payments entityId={entityId} initial={initial} />
    </EntityAccess>,
  )

  /** A table's rows once they are the answer, not the placeholders while the page asks for new ones. */
  const rowsOf = async (table: string) => {
    await screen.findByRole('table', { name: table })
    await waitFor(() => expect(screen.queryByText('Loading payments…')).toBeNull())

    return tableRows(await screen.findByRole('table', { name: table }))
  }
  const openTab = async (tab: string) => user.click(await screen.findByRole('tab', { name: tab }))
  const sortBy = async (column: string) => user.click(await screen.findByRole('button', { name: column }))
  const findBatchToggle = () => screen.findByRole('button', { name: 'Payments in BATCH-2207' })
  const toggleBatch = async () => user.click(await findBatchToggle())
  const batchRows = async () => (await rowsOf('All payments')).filter((row) => row.ID.startsWith('#'))

  const openFilters = async () => user.click(await screen.findByRole('button', { name: /^Filters/ }))
  const choose = async (filter: string, choice: string) => {
    await user.click(await screen.findByRole('button', { name: filter }))
    await user.click(await screen.findByRole('menuitemradio', { name: choice }))
  }
  const findExport = () => screen.findByRole<HTMLButtonElement>('button', { name: 'Export CSV' })
  const exportCsv = async () => {
    const button = await findExport()
    await waitFor(() => expect(button.disabled).toBe(false))
    await user.click(button)
  }
  const ids = async (table = 'All payments') => (await rowsOf(table)).map((row) => row.ID)

  return {
    user,
    container,
    rowsOf,
    openTab,
    sortBy,
    findBatchToggle,
    toggleBatch,
    batchRows,
    openFilters,
    choose,
    findExport,
    exportCsv,
    ids,
  }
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
    // The batch is on the first page, so nothing here counts as one item.
    expect(screen.getByText('Showing 26–26 of 26')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Page 2', current: 'page' })).toBeTruthy()
  })

  it('empties its rows at once for another order, keeping focus on the heading pressed', async () => {
    // Arrange: the new order never arrives.
    const { user, ids } = setup()
    await ids()
    server.use(http.get(api(endpoints.entityPayments.path), () => delay('infinite')))

    // Act
    await user.click(screen.getByRole('button', { name: 'Amount' }))

    // Assert
    expect(tableRows(screen.getByRole('table', { name: 'All payments' }))).toEqual([])
    expect(screen.getByText('Loading payments…')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Amount' }))
  })

  it('turns its page buttons at once, so a second press before the rows arrive goes on from there', async () => {
    // Arrange: the page turned to never arrives.
    const { user, ids } = setup({ page: 2 })
    await ids()
    server.use(http.get(api(endpoints.entityPayments.path), () => delay('infinite')))

    // Act
    await user.click(screen.getByRole('button', { name: 'Previous page' }))

    // Assert
    expect(screen.getByRole('button', { name: 'Page 1', current: 'page' })).toBeTruthy()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Previous page' }).disabled).toBe(true)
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

  it('links to making a payment', async () => {
    // Act
    setup()

    // Assert
    expect(await screen.findByRole('link', { name: 'New payment' })).toBeTruthy()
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

  it('keeps the order asked for in its headings while it tries again', async () => {
    // Arrange: only the first order arrives.
    const { user } = setup()
    await screen.findByRole('table', { name: 'All payments' })
    server.use(http.get(api(endpoints.entityPayments.path), () => unavailable('Down')))
    await user.click(screen.getByRole('button', { name: 'Amount' }))
    const alert = await screen.findByRole('alert')
    server.use(http.get(api(endpoints.entityPayments.path), () => delay('infinite')))

    // Act
    await user.click(within(alert).getByRole('button', { name: 'Retry' }))

    // Assert: the placeholders' headings are seen, not read out.
    const amount = screen.getByRole('columnheader', { name: 'Amount', hidden: true })
    expect(amount.getAttribute('aria-sort')).toBe('descending')
  })
})

describe('the payments filters (canvas PaymentsFilters)', () => {
  it('stay closed until their button opens them', async () => {
    // Arrange
    const { container, openFilters } = setup()
    const button = await screen.findByRole('button', { name: 'Filters' })
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('group', { name: 'Filters' })).toBeNull()

    // Act
    await openFilters()

    // Assert
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('group', { name: 'Filters' })).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it('search from the first page, and count what they leave', async () => {
    // Arrange
    const { user, openFilters, ids } = setup({ page: 2 })
    await openFilters()

    // Act
    await user.type(screen.getByRole('searchbox', { name: 'Search ID, payee or reference' }), 'oakridge')

    // Assert
    expect(await screen.findByText('Showing 1–2 of 2')).toBeTruthy()
    expect(await ids()).toEqual(['PAY-10475', 'PAY-10461'])
    expect(screen.getByRole('button', { name: 'Filters, 1 in use' })).toBeTruthy()
  })

  it('narrow by status, currency and account together', async () => {
    // Arrange
    const { openFilters, choose, ids } = setup()
    await openFilters()

    // Act
    await choose('Any status', 'Completed')
    await choose('All currencies', 'AUD · Australian dollar')
    await choose('All accounts', 'Vendors')

    // Assert
    expect(await ids()).toEqual(['PAY-10469'])
    expect(screen.getByRole('button', { name: 'Filters, 3 in use' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Status: Completed' })).toBeTruthy()
  })

  it('narrow by the days payments were created, both included', async () => {
    // Arrange
    const { user, openFilters, ids } = setup()
    await openFilters()
    await user.click(screen.getByRole('button', { name: 'Any date' }))

    // Act
    await user.type(await screen.findByLabelText('From'), '2026-12-02')
    await user.type(screen.getByLabelText('To'), '2026-12-03')

    // Assert
    expect(await ids()).toEqual(['PAY-10462', 'PAY-10461'])
    expect(screen.getByText('Created: 02/12/26 – 03/12/26')).toBeTruthy()
  })

  it('narrow by amount, as people write amounts', async () => {
    // Arrange
    const { user, openFilters, ids } = setup()
    await openFilters()
    await user.click(screen.getByRole('button', { name: 'Any amount' }))

    // Act
    await user.type(await screen.findByLabelText('Min'), '14,000')
    await user.type(screen.getByLabelText('Max'), '20000.50')

    // Assert
    expect(await ids()).toEqual(['PAY-10479', 'PAY-10466'])
    expect(screen.getByText('Amount: 14,000.00 – 20,000.50')).toBeTruthy()
  })

  it('open with a link that has some, and stay on from tab to tab', async () => {
    // Arrange
    const { openTab, ids } = setup({ currency: 'EUR' })
    expect(await screen.findByRole('group', { name: 'Filters' })).toBeTruthy()

    // Act
    await openTab('Failed 3')

    // Assert
    expect(await ids('Failed')).toEqual(['PAY-10463'])
  })

  it('leave the status to a tab that has its own', async () => {
    // Arrange
    const { openTab, ids } = setup({ status: 'completed' })

    // Act
    await openTab('Failed 3')

    // Assert
    expect(await ids('Failed')).toHaveLength(3)
    expect(screen.queryByRole('button', { name: /^(Any status|Status: )/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Filters' })).toBeTruthy()
  })

  it('clear at once, keeping the tab, and focus in the filters', async () => {
    // Arrange
    const { user, ids } = setup({ tab: 'failed', q: 'marlow', account: VENDORS, min: 5 })
    expect(await screen.findByText('No payments match')).toBeTruthy()

    // Act
    await user.click(screen.getByRole('button', { name: 'Clear all' }))

    // Assert
    expect(await ids('Failed')).toHaveLength(3)
    expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('')
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Filters' }))
    expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull()
  })

  it('leave no error behind once the filter that failed is cleared', async () => {
    // Arrange
    const { user, openFilters, choose, ids } = setup()
    await openFilters()
    await ids()
    server.use(http.get(api(endpoints.entityPayments.path), () => unavailable('Down')))
    await choose('Any status', 'Completed')
    await screen.findByRole('alert')

    // Act
    await user.click(screen.getByRole('button', { name: 'Clear all' }))

    // Assert
    expect(await ids()).toHaveLength(25)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('ignore a year typed with two digits, which a date field reads as the year 26', async () => {
    // Arrange
    const { user, openFilters, ids } = setup()
    await openFilters()
    await user.click(screen.getByRole('button', { name: 'Any date' }))

    // Act
    await user.type(await screen.findByLabelText('To'), '0026-12-02')

    // Assert
    expect(screen.getByText('Any date')).toBeTruthy()
    expect(await ids()).toHaveLength(25)
  })

  it('say so when an amount isn’t one', async () => {
    // Arrange
    const { user, openFilters } = setup()
    await openFilters()
    await user.click(screen.getByRole('button', { name: 'Any amount' }))

    // Act
    await user.type(await screen.findByRole('textbox', { name: 'Min' }), '14,00')
    await user.tab()

    // Assert
    const min = screen.getByRole('textbox', { name: 'Min', description: 'Enter an amount, like 1,000.00' })
    expect(min.getAttribute('aria-invalid')).toBe('true')
  })

  it.each<[string, PaymentsSearch]>([
    ['a search of only spaces', { q: ' ' }],
    ['a status on a tab that is one', { tab: 'drafts', status: 'completed' }],
    ['a year no payment has', { to: '0026-12-02' }],
    ['a fraction of a penny', { max: 100.005 }],
  ])('take %s in a link as no filter', async (_, link) => {
    // Act
    setup(link)

    // Assert
    expect(await screen.findByRole('button', { name: 'Filters' })).toBeTruthy()
    expect(await screen.findByText(/^Showing 1–/)).toBeTruthy()
  })

  it('drop an account that isn’t the entity’s, from an old link', async () => {
    // Act
    const { ids } = setup({ account: 'acc_unknown' })

    // Assert
    expect(await ids()).toHaveLength(25)
    expect(screen.getByRole('button', { name: 'Filters' })).toBeTruthy()
  })
})

describe('Export CSV', () => {
  it('saves every payment, not only the page shown, a batch’s one by one', async () => {
    // Arrange
    const saved = watchDownload()
    const { exportCsv } = setup()

    // Act
    await exportCsv()

    // Assert: the header, 25 single payments and the batch's 22.
    const { name, rows } = await saved()
    expect(name).toBe('payments-2026-12-15.csv')
    expect(rows).toHaveLength(48)
    expect(rows.filter((row) => row.includes(',BATCH-2207,'))).toHaveLength(22)
  })

  it('saves only what the tab and the filters leave', async () => {
    // Arrange
    const saved = watchDownload()
    const { exportCsv, rowsOf } = setup({ tab: 'awaitingApproval', q: 'northwind' })
    const shown = (await rowsOf('Awaiting approval')).map((row) => row.ID)

    // Act
    await exportCsv()

    // Assert
    const { rows } = await saved()
    expect(shown).toContain('PAY-10482')
    expect(rows.slice(1).map((row) => row.split(',')[0])).toEqual(shown)
  })

  it('has nothing to save when the filters leave nothing', async () => {
    // Act
    const { findExport } = setup({ q: 'nobody' })

    // Assert
    expect(await screen.findByText('No payments match')).toBeTruthy()
    expect((await findExport()).disabled).toBe(true)
  })

  it('says so when the payments can’t be fetched, and saves nothing', async () => {
    // Arrange
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click')
    onTestFinished(() => click.mockRestore())
    const { exportCsv, rowsOf } = setup()
    await rowsOf('All payments')
    server.use(http.get(api(endpoints.entityPayments.path), () => unavailable('Down')))

    // Act
    await exportCsv()

    // Assert
    expect(await screen.findByText('We couldn’t export the payments. Try again.')).toBeTruthy()
    expect(click).not.toHaveBeenCalled()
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

describe('a payment’s side sheet (canvas Payments)', () => {
  const details = (sheet: HTMLElement, title: string) => within(within(sheet).getByRole('region', { name: title }))
  const timeline = async (sheet: HTMLElement) =>
    within(await within(sheet).findByRole('list', { name: 'Timeline' }))
      .getAllByRole('listitem')
      .map(({ textContent }) => textContent)

  it('says where the payment is, where it goes and who can still approve it', async () => {
    // Act
    setup({ payment: 'PAY-10482' })

    // Assert
    const sheet = await screen.findByRole('dialog', { name: 'Payment PAY-10482' })
    expect(await timeline(sheet)).toEqual([
      'Created14/12/26 at 08:22Sara Okafor',
      'Approved 1 of 214/12/26 at 09:05Priya Shah',
      'Waiting for 1 more approvalApprovers: Andrew Mensah, Tom Ellis',
      'ProcessingNext',
      'Sent',
      'Completed',
    ])
    const { getByText, getByRole } = within(sheet)
    expect(getByText('12,500.00')).toBeTruthy()
    expect(getByRole('button', { name: 'PAY-10482, copy payment ID' })).toBeTruthy()
    expect(getByText('Priya Shah approved · waiting for 1 more')).toBeTruthy()
    expect(getByText(/^Your approval limit is 250,000\.00 GBP\./)).toBeTruthy()

    const { getByText: detail, getByRole: copy } = details(sheet, 'Details')
    expect(detail('Vendors · GB26 LDGR…7890 12')).toBeTruthy()
    expect(detail('Northbank plc · Manchester, United Kingdom')).toBeTruthy()
    expect(copy('button', { name: 'GB33 NRTH 2045 7741 2398 76, copy IBAN' })).toBeTruthy()
    expect(detail('Faster Payments · usually within minutes')).toBeTruthy()
    expect(detail('Not needed for this destination')).toBeTruthy()
    await expectNoAxeViolations(sheet)
  })

  it('offers what the user can do with it, disabled until it is built', async () => {
    // Act
    setup({ payment: 'PAY-10482' })

    // Assert
    expect(await screen.findByRole('button', { name: 'Approve', description: 'Not available yet.' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reject', description: 'Not available yet.' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Cancel payment' })).toBeNull()
  })

  it('lets nobody approve their own, and says who can', async () => {
    // Act
    setup({ payment: 'PAY-10479' })

    // Assert
    const sheet = within(await screen.findByRole('dialog', { name: 'Payment PAY-10479' }))
    expect(await sheet.findByText('Waiting for 2 approvals from Priya Shah or Tom Ellis')).toBeTruthy()
    expect(sheet.getByText(/^You created this payment, so someone else must approve it\./)).toBeTruthy()
    expect(sheet.getByRole('button', { name: 'Cancel payment' })).toBeTruthy()
    expect(sheet.queryByRole('button', { name: 'Approve' })).toBeNull()
  })

  it('tells someone whose limit is too low why they can’t approve it', async () => {
    // Arrange
    const entities = await apiClient.get(endpoints.entities)
    const payment = await apiClient.get(endpoints.entityPayment, undefined, { id: ACME, paymentId: 'PAY-10482' })
    server.use(
      http.get(api(endpoints.entities.path), () =>
        HttpResponse.json(entities.map((entity) => ({ ...entity, approvalLimit: 5_000_00 }))),
      ),
      http.get(api(endpoints.entityPayment.path), () => HttpResponse.json({ ...payment, approvers: [] })),
    )

    // Act
    setup({ payment: 'PAY-10482' })

    // Assert
    expect(
      await screen.findByRole('button', { name: 'Approve', description: 'Exceeds your approval limit.' }),
    ).toBeTruthy()
    expect(screen.getByText(/^Your approval limit is 5,000\.00 GBP/)).toBeTruthy()
  })

  it('shows what a conversion cost, both ways round', async () => {
    // Act
    setup({ payment: 'PAY-10469' })

    // Assert
    const sheet = await screen.findByRole('dialog', { name: 'Payment PAY-10469' })
    await within(sheet).findByText('Currency conversion')
    const { getByText } = details(sheet, 'Currency conversion')
    expect(getByText('3,632.48')).toBeTruthy()
    expect(getByText('1 GBP = 1.9300 AUD · 1 AUD = 0.5181 GBP')).toBeTruthy()
    expect(getByText('15.00')).toBeTruthy()
  })

  it('says why a returned payment failed, and where its money is', async () => {
    // Act
    setup({ payment: 'PAY-10477' })

    // Assert
    const sheet = await screen.findByRole('dialog', { name: 'Payment PAY-10477' })
    expect((await timeline(sheet)).at(-1)).toBe('Failed14/12/26 at 09:41Returned by beneficiary bank')
    expect(within(sheet).getByText('Beneficiary account closed')).toBeTruthy()
    expect(
      within(sheet).getByText(/returned this payment on 14\/12\/26 at 09:41\. 1,200\.00 GBP is back in Contractors\./),
    ).toBeTruthy()
  })

  it('never says money came back that hadn’t left', async () => {
    // Act
    setup({ payment: 'PAY-10463' })

    // Assert
    const sheet = within(await screen.findByRole('dialog', { name: 'Payment PAY-10463' }))
    expect(await sheet.findByText(/No money left /)).toBeTruthy()
    expect(sheet.queryByText(/returned/)).toBeNull()
  })

  it('opens at once on what the row says, and keeps a failure to load the rest to itself, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityPayment.path), () => unavailable('Down')))
    const { user } = setup({ payment: 'PAY-10482' })
    const sheet = within(await screen.findByRole('dialog', { name: 'Payment PAY-10482' }))
    const alert = await sheet.findByRole('alert')
    expect(sheet.getByText('12,500.00')).toBeTruthy()
    server.resetHandlers()

    // Act
    await user.click(within(alert).getByRole('button', { name: 'Retry' }))

    // Assert
    expect(await sheet.findByText('Northbank plc · Manchester, United Kingdom')).toBeTruthy()
  })

  it('opens a bulk batch: its totals, who can approve it, and every payment in it', async () => {
    // Act
    setup({ payment: 'BATCH-2207' })

    // Assert
    const sheet = await screen.findByRole('dialog', { name: 'Batch BATCH-2207' })
    expect(await timeline(sheet)).toEqual([
      'Created13/12/26 at 12:30Sara Okafor',
      'Waiting for 2 approvalsApprovers: Andrew Mensah, Priya Shah',
      'ProcessingNext',
      'Sent',
      'Completed',
    ])
    const { getByText, getByRole } = within(sheet)
    expect(getByText('48,920.00')).toBeTruthy()
    expect(getByText('+ 6,300.00 EUR · 2,840.00 USD')).toBeTruthy()
    expect(getByText('December suppliers')).toBeTruthy()
    expect(getByText(/You didn’t create this batch, so you can approve it\.$/)).toBeTruthy()
    expect(getByRole('button', { name: 'Approve', description: 'Not available yet.' })).toBeTruthy()

    const { getByText: detail } = details(sheet, 'Details')
    expect(detail('Vendors · GB26 LDGR…7890 12')).toBeTruthy()
    expect(detail('DEC-SUPPLIERS')).toBeTruthy()
    expect(detail('13/12/26')).toBeTruthy()
    expect(detail('Sara Okafor')).toBeTruthy()

    expect(getByText('12 payees')).toBeTruthy()
    const payments = within(getByRole('list', { name: '22 payments' })).getAllByRole('listitem')
    expect(payments).toHaveLength(22)
    expect(payments[0].textContent).toBe('Oakfield CateringOC-11881,240.00GBP')
    await expectNoAxeViolations(sheet)
  })

  it('still lists a batch’s payments, which its row has, when the rest can’t load', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityPayment.path), () => unavailable('Down')))

    // Act
    setup({ payment: 'BATCH-2207' })

    // Assert
    const sheet = within(await screen.findByRole('dialog', { name: 'Batch BATCH-2207' }))
    expect(await sheet.findByText('We couldn’t load the rest of this batch.')).toBeTruthy()
    expect(sheet.getByRole('list', { name: '22 payments' })).toBeTruthy()
  })

  it('opens nothing for an ID that isn’t there', async () => {
    // Act
    const { rowsOf } = setup({ payment: 'PAY-1' })

    // Assert
    expect(await rowsOf('All payments')).toHaveLength(25)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
