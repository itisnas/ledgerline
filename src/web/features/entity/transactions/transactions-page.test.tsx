import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { CLIENTS, VENDORS } from '@/server/seeds/account-ids'
import { ACME, THETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { EntityAccess } from '@/web/components/access'
import type { LedgerSearch } from './ledger-search'
import { TransactionsPage } from './transactions-page'

const server = startMockServer()

afterEach(() => {
  vi.restoreAllMocks()
})
beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

type LedgerProps = { entityId: string; initial: LedgerSearch }

/** The page as its route shows it: the search in the address, changed by the page. */
function Ledger({ entityId, initial }: LedgerProps) {
  const [search, setSearch] = useState(initial)

  return (
    <TransactionsPage
      entityId={entityId}
      search={search}
      onSearch={(change) => setSearch((last) => ({ ...last, ...change }))}
    />
  )
}

const renderLedger = (initial: LedgerSearch = {}, entityId = ACME) =>
  renderApp(
    <EntityAccess entityId={entityId}>
      <Ledger entityId={entityId} initial={initial} />
    </EntityAccess>,
  )

const table = () => screen.findByRole('table', { name: 'Transactions' })

const rows = async () =>
  within(await table())
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    )

const headers = async () =>
  within(await table())
    .getAllByRole('columnheader')
    .map((header) => header.textContent)

const COLUMNS = ['Date and time', 'Description', 'Type', 'Account', 'Reference', 'Amount']

async function choose(filter: string, choice: string) {
  await userEvent.click(await screen.findByRole('button', { name: filter }))
  await userEvent.click(await screen.findByRole('menuitemradio', { name: choice }))
}

describe('Transactions (canvas Transactions)', () => {
  it('lists every movement of money, the latest first, sixteen to a page', async () => {
    // Act
    const { container } = renderLedger()

    // Assert
    const shown = await rows()
    expect(await headers()).toEqual(COLUMNS)
    expect(shown).toHaveLength(16)
    expect(shown[0]).toEqual([
      '14/12/26 09:41',
      'Returned · Marlow & Finch LLP',
      'Payment in',
      'Contractors',
      'MF-LEGAL-11',
      '+1,200.00GBP',
    ])
    expect(shown[1].at(-1)).toBe('−50,000.00GBP')
    expect(screen.getByText('Showing 1–16 of 30 · newest first')).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it('turns to the next page and back', async () => {
    // Arrange
    renderLedger()
    await table()
    const previous = screen.getByRole<HTMLButtonElement>('button', { name: 'Previous page' })
    expect(previous.disabled).toBe(true)

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))

    // Assert
    expect(screen.getByText('Showing 17–30 of 30 · newest first')).toBeTruthy()
    expect(await rows()).toHaveLength(14)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next page' }).disabled).toBe(true)
    expect(previous.disabled).toBe(false)
  })

  it('searches the description and the reference', async () => {
    // Arrange
    renderLedger()
    await table()

    // Act
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search description or reference' }), 'trd-5521')

    // Assert
    expect(await screen.findByText('Showing 1–2 of 2 · newest first')).toBeTruthy()
  })

  it('filters by type from its menu, starting from the first page', async () => {
    // Arrange
    renderLedger({ page: 2 })
    await table()

    // Act
    await choose('All types', 'Fee')

    // Assert
    expect(screen.getByRole('button', { name: 'Type: Fee' })).toBeTruthy()
    expect((await rows()).map((row) => row[1])).toEqual(['SWIFT fee · PAY-10469', 'Monthly account fee'])
  })

  it('filters by dates, both days included', async () => {
    // Arrange
    renderLedger()
    await table()
    await userEvent.click(screen.getByRole('button', { name: 'Any date' }))

    // Act
    await userEvent.type(await screen.findByLabelText('From'), '2026-12-04')
    await userEvent.type(screen.getByLabelText('To'), '2026-12-05')

    // Assert
    expect((await rows()).map((row) => row[4])).toEqual(['TRD-5514', 'TRD-5514', 'HR-PO-5502'])
    expect(screen.getByText('Dates: 04/12/26 – 05/12/26')).toBeTruthy()
  })

  it('shows a running balance once one account and one currency are chosen', async () => {
    // Arrange
    renderLedger()
    await choose('All accounts', 'Vendors')
    expect(await headers()).toEqual(COLUMNS)

    // Act
    await choose('All currencies', 'GBP · Pound sterling')

    // Assert
    expect(await headers()).toEqual([...COLUMNS, 'Running balance'])
    expect((await rows()).slice(0, 2).map((row) => row.slice(-2))).toEqual([
      ['−50,000.00GBP', '973,698.16'],
      ['−3,201.12GBP', '1,023,698.16'],
    ])
    expect(screen.getByText('Showing 1–12 of 12 Vendors GBP lines · running balance after each line')).toBeTruthy()
  })

  it('keeps each line’s running balance when a search hides the lines around it', async () => {
    // Act
    renderLedger({ account: VENDORS, currency: 'GBP', q: 'straits' })

    // Assert
    expect((await rows()).map((row) => row.at(-1))).toEqual(['1,023,698.16'])
  })

  it('clears every filter at once, keeping focus in the filters', async () => {
    // Arrange
    renderLedger({ account: VENDORS, currency: 'GBP', q: 'straits' })
    await table()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

    // Assert
    expect(await screen.findByText('Showing 1–16 of 30 · newest first')).toBeTruthy()
    const search = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Search description or reference' })
    expect(search.value).toBe('')
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Filters' }))
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
  })

  it('says so when no line matches', async () => {
    // Act
    renderLedger({ q: 'nothing like this' })

    // Assert
    expect(await screen.findByText('No transactions match')).toBeTruthy()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Export CSV' }).disabled).toBe(true)
  })

  it('drops an account that isn’t the entity’s, from an old link', async () => {
    // Act
    renderLedger({ account: 'acc_unknown' })

    // Assert
    expect(await screen.findByText('Showing 1–16 of 30 · newest first')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'All accounts' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
  })

  it('says when an entity has no transactions yet', async () => {
    // Act
    renderLedger({}, THETA)

    // Assert
    expect(await screen.findByText('No transactions yet')).toBeTruthy()
  })

  it('while the ledger loads, its panel is marked busy and says nothing about how many there are', async () => {
    // Arrange: the transactions never arrive.
    server.use(http.get(api(endpoints.entityTransactions.path), () => delay('infinite')))

    // Act
    renderLedger()

    // Assert
    expect(await screen.findByRole('region', { name: 'Transactions', busy: true })).toBeTruthy()
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })

  it('keeps a failed ledger to its panel, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityTransactions.path), () => unavailable('Down'), { once: true }))
    renderLedger()
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toMatch(/^We couldn’t load the transactions\.Retry$/)

    // Act
    await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))

    // Assert
    expect(await rows()).toHaveLength(16)
  })
})

describe('a transaction’s side sheet (canvas TransactionsSheet)', () => {
  it('shows who paid in, from where, and what they paid into', async () => {
    // Arrange
    renderLedger()

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Corvo Logistics GmbH' }))

    // Assert
    const sheet = await screen.findByRole('dialog', { name: 'Inbound payment' })
    const { getByText, getByRole } = within(sheet)
    expect(getByText('+18,000.00')).toBeTruthy()
    expect(getByText('into Vendors · 13/12/26 at 16:10')).toBeTruthy()
    expect(getByRole('button', { name: 'DE89 3704 0044 0532 0130 00, copy Payer IBAN' })).toBeTruthy()
    expect(getByText('Hanse Handelsbank · Hamburg, Germany')).toBeTruthy()
    expect(getByRole('button', { name: 'GB26 LDGR 4012 3456 7890 12, copy Receiving IBAN' })).toBeTruthy()
    expect(getByText('SEPA Credit Transfer')).toBeTruthy()
    expect(getByRole('button', { name: 'INB-77120, copy Ledgerline ID' })).toBeTruthy()
    await expectNoAxeViolations(sheet)
  })

  it('shows any other line’s own details, with no payer', async () => {
    // Act: opened from its link.
    renderLedger({ line: 'TXN-90114' })

    // Assert
    const { getByText, queryByText } = within(await screen.findByRole('dialog', { name: 'Payment out' }))
    expect(getByText('−9,800.00')).toBeTruthy()
    expect(getByText('from Vendors · 10/12/26 at 10:44')).toBeTruthy()
    expect(getByText('Harbourline Ltd')).toBeTruthy()
    expect(getByText('HL-DEC-01')).toBeTruthy()
    expect(queryByText('Payer name')).toBeNull()
  })

  it('gives focus back to its row when it closes', async () => {
    // Arrange
    renderLedger()
    const row = await screen.findByRole('button', { name: 'Harbourline Ltd' })
    await userEvent.click(row)
    const sheet = await screen.findByRole('dialog', { name: 'Payment out' })

    // Act
    await userEvent.click(within(sheet).getByRole('button', { name: 'Close' }))

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(row))
  })

  it('opens nothing for a line that isn’t there', async () => {
    // Act
    renderLedger({ line: 'TXN-1' })

    // Assert
    expect(await rows()).toHaveLength(16)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Export CSV', () => {
  /** What the browser is handed to save: the file's name and its rows. */
  function watchDownload() {
    const saved: { name: string; file: Blob }[] = []
    let made = new Blob()
    vi.spyOn(URL, 'createObjectURL').mockImplementation((file) => {
      if (file instanceof Blob) made = file

      return 'blob:ledger'
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(this: HTMLAnchorElement) {
      saved.push({ name: this.download, file: made })
    })

    return async () => ({ name: saved[0]?.name, rows: (await saved[0]?.file.text())?.split('\r\n') })
  }

  it('saves every line the filters leave, not only the page shown', async () => {
    // Arrange
    const saved = watchDownload()
    renderLedger()
    await table()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }))

    // Assert
    const { name, rows: lines } = await saved()
    expect(name).toBe('transactions-2026-12-15.csv')
    expect(lines).toHaveLength(31)
    expect(lines?.slice(0, 3)).toEqual([
      'Date and time,Description,Type,Account,Reference,Amount,Currency',
      '2026-12-14T09:41:00Z,Returned · Marlow & Finch LLP,Payment in,Contractors,MF-LEGAL-11,1200.00,GBP',
      '2026-12-14T08:05:00Z,Trade TRD-5521 · Sell GBP,FX sell,Vendors,TRD-5521,-50000.00,GBP',
    ])
  })

  it('has the running balance when the page does, in the currency’s own decimals', async () => {
    // Arrange
    const saved = watchDownload()
    renderLedger({ account: CLIENTS, currency: 'AED' })
    await table()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }))

    // Assert
    const { rows: lines } = await saved()
    expect(lines).toEqual([
      'Date and time,Description,Type,Account,Reference,Amount,Currency,Running balance',
      '2026-12-05T08:55:00Z,Trade TRD-5514 · Buy AED,FX buy,Clients,TRD-5514,56052.00,AED,420000.00',
    ])
  })
})
