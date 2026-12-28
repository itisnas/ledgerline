import { act, screen, waitFor, within } from '@testing-library/react'
import { delay, http } from 'msw'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import {
  CONTRACTORS,
  EPSILON_CLIENT_MONEY,
  GAMMA_CLIENT_FUNDS,
  GAMMA_OPERATING,
  THETA_MAIN,
  VENDORS,
} from '@/server/seeds/account-ids'
import { ACME, EPSILON, GAMMA, THETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { watchDownload } from '@/test/watch-download'
import { EntityAccess } from '@/web/components/access'
import { AccountHeader } from '../account-detail/account-header'

const server = startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

/** Stands in for the browser's print dialog, which jsdom lacks; the test says when it closes. */
function watchPrint() {
  const opened = vi.spyOn(window, 'print').mockImplementation(() => {})
  const close = () => act(() => window.dispatchEvent(new Event('afterprint')))
  onTestFinished(() => {
    close()
    opened.mockRestore()
  })

  return { opened, close }
}

const HEADER = 'Date and time,Description,Type,Account,Reference,Amount,Currency,Running balance'

function setup(entityId = ACME, accountId = VENDORS) {
  const { user } = renderApp(
    <EntityAccess entityId={entityId}>
      <AccountHeader entityId={entityId} accountId={accountId} />
    </EntityAccess>,
  )

  const openButton = () => screen.findByRole('button', { name: 'Download statement' })
  /** The dialog opened from the account's header, whatever it holds yet. */
  const openDialog = async () => {
    await user.click(await openButton())

    return within(await screen.findByRole('dialog', { name: 'Download statement' }))
  }
  /** The dialog once its statement is in. */
  const openStatement = async () => {
    const dialog = await openDialog()
    await dialog.findByRole('combobox', { name: 'Month' })

    return dialog
  }
  type Dialog = Awaited<ReturnType<typeof openDialog>>

  const choose = async (dialog: Dialog, field: string, option: string | RegExp) => {
    await user.click(dialog.getByRole('combobox', { name: field }))
    await user.click(await screen.findByRole('option', { name: option }))
  }
  const chosen = (dialog: Dialog, field: string) => dialog.getByRole('combobox', { name: field }).textContent
  /** Waits for the statement of what was last chosen: until then the form shows the one before. */
  const loaded = (dialog: Dialog) =>
    waitFor(() => expect(dialog.getByRole('button', { name: 'Download' })).toHaveProperty('disabled', false))
  const download = async (dialog: Dialog) => {
    await loaded(dialog)
    await user.click(dialog.getByRole('button', { name: 'Download' }))
  }
  const downloadCsv = async (dialog: Dialog) => {
    await user.click(dialog.getByRole('radio', { name: /^CSV/ }))
    await download(dialog)
  }

  /** A transfer from Vendors, made from the account's header. */
  const transfer = async () => {
    await user.click(await screen.findByRole('button', { name: 'Transfer' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Internal transfer' }))
    await user.click(await dialog.findByRole('radio', { name: /^Contractors/ }))
    await user.type(dialog.getByRole('textbox', { name: 'Amount' }), '25,000.00')
    await user.type(dialog.getByRole('textbox', { name: 'Reference' }), 'January float')
    await user.click(dialog.getByRole('button', { name: /^Transfer/ }))
    await screen.findByText('Transfer made')
  }

  return { user, openButton, openDialog, openStatement, choose, chosen, loaded, download, downloadCsv, transfer }
}

describe('Download statement (canvas AccountStatement)', () => {
  it('opens on the account and its last full month, as a PDF of every currency', async () => {
    // Arrange
    const { openStatement, chosen } = setup(ACME, CONTRACTORS)

    // Act
    const dialog = await openStatement()

    // Assert
    expect(chosen(dialog, 'Account')).toContain('Contractors · GB30 LDGR…7891 34')
    expect(chosen(dialog, 'Month')).toContain('November 2026')
    expect(dialog.getByRole('radio', { name: /^PDF/, checked: true })).toBeDefined()
    expect(dialog.getByRole('checkbox', { name: 'All 6 currencies in one statement', checked: true })).toBeDefined()
    await expectNoAxeViolations(screen.getByRole('dialog'))
  })

  it('prints the month as a PDF: each currency’s lines between its opening and closing balances', async () => {
    // Arrange
    const print = watchPrint()
    const { openStatement, download } = setup(ACME, CONTRACTORS)
    const dialog = await openStatement()

    // Act
    await download(dialog)

    // Assert
    await waitFor(() => expect(print.opened).toHaveBeenCalledOnce())
    const paper = screen.getByRole('article', { name: 'Statement' })
    expect(within(paper).getByText('November 2026')).toBeDefined()
    expect(within(paper).getByText('ACME CORP LTD')).toBeDefined()
    expect(within(paper).getAllByRole('table')).toHaveLength(6)
    expect(tableRows(within(paper).getByRole('table', { name: 'GBP · Pound sterling' }))).toEqual([
      { Date: 'Opening balance', Balance: '595,832.75' },
      {
        Date: '30/11/26',
        Description: 'Fernhill Design Studio',
        Reference: 'FDS-1098',
        Amount: '−3,900.00',
        Balance: '591,932.75',
      },
      { Date: 'Closing balance', Balance: '591,932.75' },
    ])
    await expectNoAxeViolations(paper)
  })

  it('names the PDF after the statement, and puts the page back once it’s printed', async () => {
    // Arrange
    document.title = 'Contractors · Ledgerline'
    const print = watchPrint()
    const { openStatement, download } = setup(ACME, CONTRACTORS)
    await download(await openStatement())
    await waitFor(() => expect(document.title).toBe('statement-contractors-2026-11'))

    // Act
    print.close()

    // Assert
    expect(document.title).toBe('Contractors · Ledgerline')
    expect(screen.queryByRole('article')).toBeNull()
  })

  it('prints this month so far as such', async () => {
    // Arrange
    const print = watchPrint()
    const { openStatement, download } = setup()
    const dialog = await openStatement()

    // Act
    await download(dialog)

    // Assert
    await waitFor(() => expect(print.opened).toHaveBeenCalledOnce())
    expect(within(screen.getByRole('article')).getByText('December 2026 (so far)')).toBeDefined()
  })

  it('saves the month as a CSV: each currency’s lines between its opening and closing balances', async () => {
    // Arrange
    const saved = watchDownload()
    const { openStatement, downloadCsv } = setup(ACME, CONTRACTORS)
    const dialog = await openStatement()

    // Act
    await downloadCsv(dialog)

    // Assert
    const { name, rows } = await saved()
    expect(name).toBe('statement-contractors-2026-11.csv')
    expect(rows).toEqual([
      HEADER,
      ',Opening balance,,Contractors,,,GBP,595832.75',
      '2026-11-30T10:15:00Z,Fernhill Design Studio,Payment out,Contractors,FDS-1098,-3900.00,GBP,591932.75',
      ',Closing balance,,Contractors,,,GBP,591932.75',
      ',Opening balance,,Contractors,,,EUR,120400.00',
      ',Closing balance,,Contractors,,,EUR,120400.00',
      ',Opening balance,,Contractors,,,USD,77000.00',
      '2026-11-28T10:02:00Z,Trade TRD-5512 · Sell USD,FX sell,Contractors,TRD-5512,-8000.00,USD,69000.00',
      ',Closing balance,,Contractors,,,USD,69000.00',
      ',Opening balance,,Contractors,,,AUD,58000.00',
      ',Closing balance,,Contractors,,,AUD,58000.00',
      ',Opening balance,,Contractors,,,CAD,30234.00',
      '2026-11-28T10:02:00Z,Trade TRD-5512 · Buy CAD,FX buy,Contractors,TRD-5512,11016.00,CAD,41250.00',
      ',Closing balance,,Contractors,,,CAD,41250.00',
      ',Opening balance,,Contractors,,,JPY,4800000',
      ',Closing balance,,Contractors,,,JPY,4800000',
    ])
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('saves this month so far, and says it isn’t over', async () => {
    // Arrange
    const saved = watchDownload()
    const { openStatement, choose, downloadCsv } = setup(ACME, CONTRACTORS)
    const dialog = await openStatement()
    await choose(dialog, 'Month', 'December 2026 (so far)')

    // Act
    await downloadCsv(dialog)

    // Assert
    const { name, rows } = await saved()
    expect(name).toBe('statement-contractors-2026-12-so-far.csv')
    expect(rows).toContain(',Closing balance,,Contractors,,,GBP,612682.75')
  })

  it('saves one currency when asked for only that', async () => {
    // Arrange
    const saved = watchDownload()
    const { user, openStatement, choose, downloadCsv } = setup(ACME, CONTRACTORS)
    const dialog = await openStatement()
    await user.click(dialog.getByRole('checkbox', { name: /^All 6 currencies/ }))
    await choose(dialog, 'Currency', /^USD/)

    // Act
    await downloadCsv(dialog)

    // Assert
    const { name, rows } = await saved()
    expect(name).toBe('statement-contractors-2026-11-usd.csv')
    expect(rows?.slice(1).every((row) => row.includes(',USD,'))).toBe(true)
    expect(rows).toHaveLength(4)
  })

  it('has nothing to choose in an account with one currency', async () => {
    // Arrange
    const { openStatement } = setup(GAMMA, GAMMA_CLIENT_FUNDS)

    // Act
    const dialog = await openStatement()

    // Assert
    expect(dialog.queryByRole('checkbox')).toBeNull()
    expect(dialog.queryByRole('combobox', { name: 'Currency' })).toBeNull()
  })

  it('moves to a month and a currency the newly chosen account has', async () => {
    // Arrange: Contractors has November and Australian dollars; Vendors has neither.
    const { user, openStatement, choose, chosen, loaded } = setup(ACME, CONTRACTORS)
    const dialog = await openStatement()
    await user.click(dialog.getByRole('checkbox', { name: /^All 6 currencies/ }))
    await choose(dialog, 'Currency', /^AUD/)

    // Act
    await choose(dialog, 'Account', /^Vendors/)
    await loaded(dialog)

    // Assert
    expect(chosen(dialog, 'Month')).toContain('December 2026 (so far)')
    expect(chosen(dialog, 'Currency')).toContain('GBP')
    expect(dialog.getByRole('checkbox', { name: 'All 5 currencies in one statement' })).toBeDefined()
  })

  it('stays on its month when the newly chosen account has it too', async () => {
    // Arrange: Vendors has only December, where Contractors would open on November.
    const { openStatement, choose, chosen, loaded } = setup()
    const dialog = await openStatement()

    // Act
    await choose(dialog, 'Account', /^Contractors/)
    await loaded(dialog)

    // Assert
    expect(chosen(dialog, 'Month')).toContain('December 2026 (so far)')
  })

  it('goes back to the whole account when the newly chosen one has a single currency', async () => {
    // Arrange
    const { user, openStatement, choose } = setup(GAMMA, GAMMA_OPERATING)
    const dialog = await openStatement()
    await user.click(dialog.getByRole('checkbox', { name: /^All 2 currencies/ }))

    // Act
    await choose(dialog, 'Account', /^Client funds/)

    // Assert
    expect(dialog.queryByRole('checkbox')).toBeNull()
    expect(dialog.queryByRole('combobox', { name: 'Currency' })).toBeNull()
  })

  it('says how many transactions the statement has', async () => {
    // Arrange
    const { openStatement } = setup(ACME, CONTRACTORS)

    // Act
    const dialog = await openStatement()

    // Assert
    expect(dialog.getByRole('combobox', { name: 'Month', description: '3 transactions.' })).toBeDefined()
  })

  it('has only balances for a month with no transactions, and says so', async () => {
    // Arrange
    const saved = watchDownload()
    const { openStatement, downloadCsv } = setup(THETA, THETA_MAIN)
    const dialog = await openStatement()
    const onlyBalances = 'No transactions: the statement has only balances.'
    expect(dialog.getByRole('combobox', { name: 'Month', description: onlyBalances })).toBeDefined()

    // Act
    await downloadCsv(dialog)

    // Assert
    const { rows } = await saved()
    expect(rows?.slice(0, 3)).toEqual([
      HEADER,
      ',Opening balance,,Main account,,,GBP,0.00',
      ',Closing balance,,Main account,,,GBP,0.00',
    ])
  })

  it('is open to a Viewer', async () => {
    // Arrange
    const { openStatement } = setup(EPSILON, EPSILON_CLIENT_MONEY)

    // Act
    const dialog = await openStatement()

    // Assert
    expect(dialog.getByRole('button', { name: 'Download' })).toHaveProperty('disabled', false)
  })

  it('opens and closes from the keyboard, and gives focus back when closed', async () => {
    // Arrange
    const { user, openButton } = setup()
    const button = await openButton()
    button.focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('dialog', { name: 'Download statement' })

    // Act
    await user.keyboard('{Escape}')

    // Assert
    await waitFor(() => expect(document.activeElement).toBe(button))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('keeps its form while another month loads, with nothing to download until it is here', async () => {
    // Arrange: the month chosen never arrives.
    const { openStatement, choose, chosen } = setup(ACME, CONTRACTORS)
    const dialog = await openStatement()
    server.use(http.get(api(endpoints.accountStatement.path), () => delay('infinite')))

    // Act
    await choose(dialog, 'Month', 'December 2026 (so far)')

    // Assert
    expect(chosen(dialog, 'Month')).toContain('December 2026 (so far)')
    expect(dialog.getByRole('combobox', { name: 'Month', description: 'Getting the statement…' })).toBeDefined()
    expect(dialog.getByRole('button', { name: 'Download' })).toHaveProperty('disabled', true)
  })

  it('says when the statement can’t be loaded, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.accountStatement.path), () => unavailable('Down')))
    const { user, openDialog } = setup()
    const dialog = await openDialog()
    expect((await dialog.findByRole('alert')).textContent).toMatch(/^We couldn’t load the statement\.Retry$/)
    server.resetHandlers()

    // Act
    await user.click(dialog.getByRole('button', { name: 'Retry' }))

    // Assert
    expect(await dialog.findByRole('combobox', { name: 'Month' })).toBeDefined()
  })

  it('gets a month that failed, once it is chosen again after a retry', async () => {
    // Arrange
    const { user, openStatement, choose, loaded } = setup(ACME, CONTRACTORS)
    const dialog = await openStatement()
    server.use(http.get(api(endpoints.accountStatement.path), () => unavailable('Down')))
    await choose(dialog, 'Month', 'December 2026 (so far)')
    await dialog.findByRole('alert')
    server.resetHandlers()
    await user.click(dialog.getByRole('button', { name: 'Retry' }))
    await dialog.findByRole('combobox', { name: 'Month' })

    // Act
    await choose(dialog, 'Month', 'December 2026 (so far)')

    // Assert
    await loaded(dialog)
    expect(dialog.queryByRole('alert')).toBeNull()
  })

  it('waits for a transfer just made, so the file has it', async () => {
    // Arrange: the statement was seen before the transfer, and the new one is slow.
    const saved = watchDownload()
    const { user, openStatement, transfer, downloadCsv } = setup()
    await openStatement()
    await user.keyboard('{Escape}')
    server.use(http.get(api(endpoints.accountStatement.path), () => delay(1000).then(() => undefined)))
    await transfer()

    // Act
    await downloadCsv(await openStatement())

    // Assert
    const { rows } = await saved()
    expect(rows?.some((row) => row.includes('January float'))).toBe(true)
  })

  it('offers no statement from before a transfer when the new one can’t be loaded', async () => {
    // Arrange
    const { user, openStatement, openDialog, transfer } = setup()
    await openStatement()
    await user.keyboard('{Escape}')
    server.use(http.get(api(endpoints.accountStatement.path), () => unavailable('Down')))
    await transfer()

    // Act
    const dialog = await openDialog()

    // Assert
    expect((await dialog.findByRole('alert')).textContent).toContain('We couldn’t load the statement.')
    expect(dialog.queryByRole('button', { name: 'Download' })).toBeNull()
  })
})
