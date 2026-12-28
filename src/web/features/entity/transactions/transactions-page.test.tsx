import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { CLIENTS, THETA_MAIN, VENDORS } from '@/server/seeds/account-ids'
import { ACME, THETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { watchDownload } from '@/test/watch-download'
import { apiClient } from '@/web/api/client'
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

interface LedgerProps {
  entityId: string
  initial: LedgerSearch
}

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

const COLUMNS = ['Date and time', 'Description', 'Type', 'Account', 'Reference', 'Amount']

function setup(initial: LedgerSearch = {}, entityId = ACME) {
  const { user, container } = renderApp(
    <EntityAccess entityId={entityId}>
      <Ledger entityId={entityId} initial={initial} />
    </EntityAccess>,
  )

  const table = () => screen.findByRole('table', { name: 'Transactions' })
  /** The rows once they are the answer, not the placeholders while the page asks for new ones. */
  const rows = async () => {
    await table()
    await waitFor(() => expect(screen.queryByText('Loading transactions…')).toBeNull())

    return tableRows(await table())
  }
  const headers = async () =>
    within(await table())
      .getAllByRole('columnheader')
      .map((header) => header.textContent)

  const choose = async (filter: string, choice: string) => {
    await user.click(await screen.findByRole('button', { name: filter }))
    await user.click(await screen.findByRole('menuitemradio', { name: choice }))
  }

  return { user, container, table, rows, headers, choose }
}

describe('Transactions (canvas Transactions)', () => {
  it('lists every movement of money, the latest first, sixteen to a page', async () => {
    // Act
    const { container, rows, headers } = setup()

    // Assert
    const shown = await rows()
    expect(await headers()).toEqual(COLUMNS)
    expect(shown).toHaveLength(16)
    expect(shown[0]).toEqual({
      'Date and time': '14/12/26 09:41',
      Description: 'Returned · Marlow & Finch LLP',
      Type: 'Payment in',
      Account: 'Contractors',
      Reference: 'MF-LEGAL-11',
      Amount: '+1,200.00GBP',
    })
    expect(shown[1].Amount).toBe('−50,000.00GBP')
    expect(screen.getByText('Showing 1–16 of 30 · newest first')).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it('turns to the next page and back', async () => {
    // Arrange
    const { user, table, rows } = setup()
    await table()
    const previous = screen.getByRole<HTMLButtonElement>('button', { name: 'Previous page' })
    expect(previous.disabled).toBe(true)

    // Act
    await user.click(screen.getByRole('button', { name: 'Next page' }))

    // Assert
    expect(await rows()).toHaveLength(14)
    expect(screen.getByText('Showing 17–30 of 30 · newest first')).toBeTruthy()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next page' }).disabled).toBe(true)
    expect(previous.disabled).toBe(false)
  })

  it('empties its rows at once for the next page, its headings and page buttons staying', async () => {
    // Arrange: the next page never arrives.
    const { user, rows } = setup()
    await rows()
    server.use(http.get(api(endpoints.entityTransactions.path), () => delay('infinite')))

    // Act
    await user.click(screen.getByRole('button', { name: 'Next page' }))

    // Assert
    expect(tableRows(screen.getByRole('table', { name: 'Transactions' }))).toEqual([])
    expect(screen.getByText('Loading transactions…')).toBeTruthy()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Previous page' }).disabled).toBe(false)
  })

  it('shows a page it already has at once', async () => {
    // Arrange: on the second page, with nothing more to come from the API.
    const { user } = setup()
    await user.click(await screen.findByRole('button', { name: 'Next page' }))
    await screen.findByText('Showing 17–30 of 30 · newest first')
    server.use(http.get(api(endpoints.entityTransactions.path), () => delay('infinite')))

    // Act
    await user.click(screen.getByRole('button', { name: 'Previous page' }))

    // Assert
    expect(screen.getByText('Showing 1–16 of 30 · newest first')).toBeTruthy()
    expect(tableRows(screen.getByRole('table', { name: 'Transactions' }))).toHaveLength(16)
  })

  it('searches the description and the reference', async () => {
    // Arrange
    const { user, table } = setup()
    await table()

    // Act
    await user.type(screen.getByRole('searchbox', { name: 'Search description or reference' }), 'trd-5521')

    // Assert
    expect(await screen.findByText('Showing 1–2 of 2 · newest first')).toBeTruthy()
  })

  it('filters by type from its menu, starting from the first page', async () => {
    // Arrange
    const { table, rows, choose } = setup({ page: 2 })
    await table()

    // Act
    await choose('All types', 'Fee')

    // Assert
    expect(screen.getByRole('button', { name: 'Type: Fee' })).toBeTruthy()
    expect((await rows()).map((row) => row.Description)).toEqual(['SWIFT fee · PAY-10469', 'Monthly account fee'])
  })

  it('filters by dates, both days included', async () => {
    // Arrange
    const { user, table, rows } = setup()
    await table()
    await user.click(screen.getByRole('button', { name: 'Any date' }))

    // Act
    await user.type(await screen.findByLabelText('From'), '2026-12-04')
    await user.type(screen.getByLabelText('To'), '2026-12-05')

    // Assert
    expect((await rows()).map((row) => row.Reference)).toEqual(['TRD-5514', 'TRD-5514', 'HR-PO-5502'])
    expect(screen.getByText('Dates: 04/12/26 – 05/12/26')).toBeTruthy()
  })

  it('shows a running balance once one account and one currency are chosen', async () => {
    // Arrange
    const { rows, headers, choose } = setup()
    await choose('All accounts', 'Vendors')
    await rows()
    expect(await headers()).toEqual(COLUMNS)

    // Act
    await choose('All currencies', 'GBP · Pound sterling')

    // Assert
    const shown = await rows()
    expect(await headers()).toEqual([...COLUMNS, 'Running balance'])
    expect(shown.slice(0, 2)).toMatchObject([
      { Amount: '−50,000.00GBP', 'Running balance': '973,698.16' },
      { Amount: '−3,201.12GBP', 'Running balance': '1,023,698.16' },
    ])
    expect(screen.getByText('Showing 1–12 of 12 Vendors GBP lines · running balance after each line')).toBeTruthy()
  })

  it('keeps each line’s running balance when a search hides the lines around it', async () => {
    // Act
    const { rows } = setup({ account: VENDORS, currency: 'GBP', q: 'straits' })

    // Assert
    expect((await rows()).map((row) => row['Running balance'])).toEqual(['1,023,698.16'])
  })

  it('clears every filter at once, keeping focus in the filters', async () => {
    // Arrange
    const { user, table } = setup({ account: VENDORS, currency: 'GBP', q: 'straits' })
    await table()

    // Act
    await user.click(screen.getByRole('button', { name: 'Clear' }))

    // Assert
    expect(await screen.findByText('Showing 1–16 of 30 · newest first')).toBeTruthy()
    const search = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Search description or reference' })
    expect(search.value).toBe('')
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Filters' }))
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
  })

  it('says so when no line matches', async () => {
    // Act
    setup({ q: 'nothing like this' })

    // Assert
    expect(await screen.findByText('No transactions match')).toBeTruthy()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Export CSV' }).disabled).toBe(true)
  })

  it('drops an account that isn’t the entity’s, from an old link', async () => {
    // Act
    setup({ account: 'acc_unknown' })

    // Assert
    expect(await screen.findByText('Showing 1–16 of 30 · newest first')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'All accounts' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
  })

  it('says when an entity has no transactions yet', async () => {
    // Act
    setup({}, THETA)

    // Assert
    expect(await screen.findByText('No transactions yet')).toBeTruthy()
  })

  it('still says so, not that a filter matches nothing, when the first line is counted before it arrives', async () => {
    // Arrange: the account counts a payment the ledger's answer doesn't have yet.
    await apiClient.send(endpoints.simulateInbound, {
      accountId: THETA_MAIN,
      currency: 'GBP',
      amount: 1_00,
      payer: 'Northwind Traders',
    })
    server.use(
      http.get(api(endpoints.entityTransactions.path), () =>
        HttpResponse.json({ items: [], page: 1, pageSize: 16, total: 0 }),
      ),
    )

    // Act
    setup({}, THETA)

    // Assert
    expect(await screen.findByText('No transactions yet')).toBeTruthy()
    expect(screen.queryByText('No transactions match')).toBeNull()
  })

  it('keeps a failed ledger to its panel, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityTransactions.path), () => unavailable('Down')))
    const { user, rows } = setup()
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toMatch(/^We couldn’t load the transactions\.Retry$/)
    server.resetHandlers()

    // Act
    await user.click(within(alert).getByRole('button', { name: 'Retry' }))

    // Assert
    expect(await rows()).toHaveLength(16)
  })
})

describe('a transaction’s side sheet (canvas TransactionsSheet)', () => {
  it('shows who paid in, from where, and what they paid into', async () => {
    // Arrange
    const { user } = setup()

    // Act
    await user.click(await screen.findByRole('button', { name: 'Corvo Logistics GmbH' }))

    // Assert
    const sheet = await screen.findByRole('dialog', { name: 'Inbound payment' })
    const { getByText, getByRole, findByText } = within(sheet)
    expect(getByText('+18,000.00')).toBeTruthy()
    expect(getByText('into Vendors · 13/12/26 at 16:10')).toBeTruthy()
    expect(await findByText('Hanse Handelsbank · Hamburg, Germany')).toBeTruthy()
    expect(getByRole('button', { name: 'DE89 3704 0044 0532 0130 00, copy Payer IBAN' })).toBeTruthy()
    expect(getByRole('button', { name: 'GB26 LDGR 4012 3456 7890 12, copy Receiving IBAN' })).toBeTruthy()
    expect(getByText('SEPA Credit Transfer')).toBeTruthy()
    expect(getByRole('button', { name: 'INB-77120, copy Ledgerline ID' })).toBeTruthy()
    await expectNoAxeViolations(sheet)
  })

  it('shows any other line’s own details, with no payer', async () => {
    // Act: opened from its link.
    setup({ line: 'TXN-90114' })

    // Assert
    const { getByText, queryByText } = within(await screen.findByRole('dialog', { name: 'Payment out' }))
    expect(getByText('−9,800.00')).toBeTruthy()
    expect(getByText('from Vendors · 10/12/26 at 10:44')).toBeTruthy()
    expect(getByText('Harbourline Ltd')).toBeTruthy()
    expect(getByText('HL-DEC-01')).toBeTruthy()
    expect(queryByText('Payer name')).toBeNull()
  })

  it('opens from its link whichever page the line is on', async () => {
    // Act
    setup({ line: 'INB-77061' })

    // Assert
    const { getByText } = within(await screen.findByRole('dialog', { name: 'Inbound payment' }))
    expect(getByText('into Clients · 30/11/26 at 14:35')).toBeTruthy()
    expect(getByText('Payer name')).toBeTruthy()
  })

  it('opens at once on what the row says, and keeps a failure to load the payer to itself, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityTransaction.path), () => unavailable('Down')))
    const { user } = setup()
    await user.click(await screen.findByRole('button', { name: 'Corvo Logistics GmbH' }))
    const sheet = within(await screen.findByRole('dialog', { name: 'Inbound payment' }))
    const alert = await sheet.findByRole('alert')
    expect(sheet.getByText('+18,000.00')).toBeTruthy()
    expect(sheet.getByRole('button', { name: /copy Receiving IBAN$/ })).toBeTruthy()
    expect(sheet.getByRole('button', { name: 'INB-77120, copy Ledgerline ID' })).toBeTruthy()
    server.resetHandlers()

    // Act
    await user.click(within(alert).getByRole('button', { name: 'Retry' }))

    // Assert
    expect(await sheet.findByText('Hanse Handelsbank · Hamburg, Germany')).toBeTruthy()
  })

  it('gives focus back to its row when it closes', async () => {
    // Arrange
    const { user } = setup()
    const row = await screen.findByRole('button', { name: 'Harbourline Ltd' })
    await user.click(row)
    const sheet = await screen.findByRole('dialog', { name: 'Payment out' })

    // Act
    await user.click(within(sheet).getByRole('button', { name: 'Close' }))

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(row))
  })

  it('opens nothing for a line that isn’t there', async () => {
    // Act
    const { rows } = setup({ line: 'TXN-1' })

    // Assert
    expect(await rows()).toHaveLength(16)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Export CSV', () => {
  it('saves every line the filters leave, not only the page shown', async () => {
    // Arrange
    const saved = watchDownload()
    const { user, table } = setup()
    await table()

    // Act
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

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

  it('asks for a long ledger a page at a time, and saves a line once when a new one moves it to the next page', async () => {
    // Arrange: page 2 starts with page 1's last line again.
    const saved = watchDownload()
    const { user, table } = setup()
    await table()
    const { items } = await apiClient.get(endpoints.entityTransactions, undefined, { id: ACME, pageSize: 1 })
    const lines = (first: number, last: number) =>
      Array.from({ length: last - first + 1 }, (_, index) => ({ ...items[0], id: `TXN-${first + index}` }))
    server.use(
      http.get(api(endpoints.entityTransactions.path), ({ request }) =>
        HttpResponse.json(
          new URL(request.url).searchParams.get('page') === '2'
            ? { items: lines(100, 150), page: 2, pageSize: 100, total: 151 }
            : { items: lines(1, 100), page: 1, pageSize: 100, total: 150 },
        ),
      ),
    )

    // Act
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

    // Assert: the header, then every line once.
    expect((await saved()).rows).toHaveLength(151)
  })

  it('names the accounts it was asked for, even when another entity’s page is open by the time it is ready', async () => {
    // Arrange: Acme's lines wait until Theta's page is open.
    const saved = watchDownload()
    let answer = () => {}
    const held = new Promise<void>((resolve) => (answer = resolve))
    function TwoEntities() {
      const [entityId, setEntityId] = useState(ACME)

      return (
        <EntityAccess entityId={entityId}>
          <button onClick={() => setEntityId(THETA)}>Open Theta</button>
          <Ledger entityId={entityId} initial={{}} />
        </EntityAccess>
      )
    }
    const { user } = renderApp(<TwoEntities />)
    await screen.findByRole('table', { name: 'Transactions' })
    server.use(
      http.get(api(endpoints.entityTransactions.path), async ({ params }) => {
        if (params.id === ACME) await held
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))
    await user.click(screen.getByRole('button', { name: 'Open Theta' }))
    await screen.findByText('No transactions yet')

    // Act
    answer()

    // Assert
    const { rows: lines } = await saved()
    expect(lines?.[1]).toContain(',Contractors,')
  })

  it('says so when the lines can’t be fetched, and saves nothing', async () => {
    // Arrange
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click')
    const { user, table } = setup()
    await table()
    server.use(http.get(api(endpoints.entityTransactions.path), () => unavailable('Down')))

    // Act
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

    // Assert
    expect(await screen.findByText('We couldn’t export the transactions. Try again.')).toBeTruthy()
    expect(click).not.toHaveBeenCalled()
  })

  it('has the running balance when the page does, in the currency’s own decimals', async () => {
    // Arrange
    const saved = watchDownload()
    const { user, table } = setup({ account: CLIENTS, currency: 'AED' })
    await table()

    // Act
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

    // Assert
    const { rows: lines } = await saved()
    expect(lines).toEqual([
      'Date and time,Description,Type,Account,Reference,Amount,Currency,Running balance',
      '2026-12-05T08:55:00Z,Trade TRD-5514 · Buy AED,FX buy,Clients,TRD-5514,56052.00,AED,420000.00',
    ])
  })
})
