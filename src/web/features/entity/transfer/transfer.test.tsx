import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type Role } from '@/contract'
import { api } from '@/server/http'
import { problem, unavailable } from '@/server/responses'
import { BETA_OPERATIONS, CONTRACTORS, GAMMA_OPERATING, THETA_MAIN, VENDORS } from '@/server/seeds/account-ids'
import { ACME, BETA, GAMMA, THETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { apiClient } from '@/web/api/client'
import { EntityAccess } from '@/web/components/access'
import { AccountDetail } from '../account-detail/account-detail'
import { DEFAULT_DETAILS } from '../account-detail/details-tab'
import { EntityDashboard } from '../overview/entity-dashboard'

const server = startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

/** The account's page, as the entity layout draws it: inside the entity's access. */
function Account({ entityId = ACME, accountId = VENDORS }) {
  const [detailsTab, setDetailsTab] = useState(DEFAULT_DETAILS)

  return (
    <EntityAccess entityId={entityId}>
      <AccountDetail entityId={entityId} accountId={accountId} detailsTab={detailsTab} onDetailsTab={setDetailsTab} />
    </EntityAccess>
  )
}

function Dashboard() {
  return (
    <EntityAccess entityId={ACME}>
      <EntityDashboard entityId={ACME} />
    </EntityAccess>
  )
}

const setRole = (entityId: string, role: Role) =>
  apiClient.send(endpoints.updateDemoSettings, { role: { entityId, role } })

/** The transfer never gets its answer. */
const holdTransfer = () => server.use(http.post(api(endpoints.internalTransfer.path), () => delay('infinite')))

const failTransfer = () =>
  server.use(http.post(api(endpoints.internalTransfer.path), () => unavailable('Down'), { once: true }))

function setup(page = <Account />) {
  const { user } = renderApp(page)

  /** The dialog, once its accounts are in. */
  const openedDialog = async () => {
    const dialog = within(await screen.findByRole('dialog', { name: 'Internal transfer' }))
    await dialog.findByRole('radiogroup', { name: 'To' })

    return dialog
  }
  type Dialog = Awaited<ReturnType<typeof openedDialog>>

  const openTransfer = async () => {
    await user.click(await screen.findByRole('button', { name: 'Transfer' }))

    return openedDialog()
  }
  /** On the dashboard, from its New payment menu. */
  const openFromMenu = async () => {
    await user.click(await screen.findByRole('button', { name: 'New payment' }))
    await user.click(
      await screen.findByRole('menuitem', { name: /Internal transfer.*Between your own accounts, instant/ }),
    )

    return openedDialog()
  }
  const fillIn = async (
    dialog: Dialog,
    { to = /^Contractors/, amount = '25,000.00', reference = 'January float' } = {},
  ) => {
    await user.click(dialog.getByRole('radio', { name: to }))
    await user.type(dialog.getByRole('textbox', { name: 'Amount' }), amount)
    await user.type(dialog.getByRole('textbox', { name: 'Reference' }), reference)
  }
  const submit = (dialog: Dialog) => user.click(dialog.getByRole('button', { name: /^Transfer/ }))

  const transactions = () => screen.findByRole('table', { name: 'Transactions in Vendors' })
  /** The ledger's rows for the transfer these tests make. */
  const transferRows = async () => tableRows(await transactions()).filter((each) => each.Reference === 'January float')
  const availableGbp = () => tableRows(screen.getByRole('table', { name: 'Balances' }))[0].Available

  return { user, openTransfer, openFromMenu, fillIn, submit, transactions, transferRows, availableGbp }
}

describe('The Internal transfer dialog (canvas AccountTransfer)', () => {
  it('opens from the account it is on, with the entity’s other accounts to choose from', async () => {
    // Arrange
    const { openTransfer } = setup()

    // Act
    const dialog = await openTransfer()

    // Assert
    expect(dialog.getByRole('combobox', { name: 'From' }).textContent).toContain('Vendors · GBP · 973,698.16 available')
    const own = within(dialog.getByRole('group', { name: 'Your accounts' }))
    expect(own.getAllByRole('radio')).toHaveLength(2)
    expect(own.getByRole('radio', { name: /^Contractors.*7891 34$/ })).toBeDefined()
    expect(own.getByRole('radio', { name: /^Clients.*7892 56$/ })).toBeDefined()
    expect(dialog.getByText('No sub-accounts under Acme Corp')).toBeDefined()
    expect(dialog.getByText('Transfers between your accounts are instant and free.')).toBeDefined()
    await expectNoAxeViolations(screen.getByRole('dialog'))
  })

  it('names the amount on its button as it is typed, and counts the reference', async () => {
    // Arrange
    const { openTransfer, fillIn } = setup()
    const dialog = await openTransfer()

    // Act
    await fillIn(dialog, { amount: '25000' })

    // Assert
    expect(dialog.getByRole('button', { name: 'Transfer 25,000.00 GBP' })).toBeDefined()
    expect(dialog.getByText('Only your team sees this. 13 of 140 characters.')).toBeDefined()
  })

  it('says what each empty answer needs, and sends nothing', async () => {
    // Arrange
    const { openTransfer, submit } = setup()
    const dialog = await openTransfer()

    // Act
    await submit(dialog)

    // Assert
    expect(await dialog.findByText('Choose an account to transfer to')).toBeDefined()
    expect(
      dialog.getByRole('textbox', { name: 'Amount', description: /Enter an amount, like 25,000\.00/ }),
    ).toBeDefined()
    expect(dialog.getByRole('textbox', { name: 'Reference', description: /Enter a reference/ })).toBeDefined()
  })

  it('refuses more than is available, by the server’s own rule', async () => {
    // Arrange
    const { openTransfer, fillIn, submit } = setup()
    const dialog = await openTransfer()
    await fillIn(dialog, { amount: '973,698.17' })

    // Act
    await submit(dialog)

    // Assert
    expect(await dialog.findByText('That’s more than Vendors has available')).toBeDefined()
  })

  it('offers the currencies the sending account holds, and what it has of the one chosen', async () => {
    // Arrange
    const { user, openTransfer } = setup()
    const dialog = await openTransfer()
    await user.click(dialog.getByRole('combobox', { name: 'Currency' }))
    const offered = (await screen.findAllByRole('option')).map((option) => option.textContent.slice(0, 3))

    // Act
    await user.click(screen.getByRole('option', { name: /CHF/ }))

    // Assert
    expect(offered).toEqual(['GBP', 'EUR', 'USD', 'CHF', 'SEK'])
    expect(await dialog.findByText('Available: 18,650.00 CHF')).toBeDefined()
  })

  it('changing the sending account drops a currency it doesn’t hold and an account it can’t send to', async () => {
    // Arrange: CHF to Contractors, which is about to be the sender.
    const { user, openTransfer } = setup()
    const dialog = await openTransfer()
    await user.click(dialog.getByRole('radio', { name: /^Contractors/ }))
    await user.click(dialog.getByRole('combobox', { name: 'Currency' }))
    await user.click(await screen.findByRole('option', { name: /CHF/ }))

    // Act
    await user.click(dialog.getByRole('combobox', { name: 'From' }))
    await user.click(await screen.findByRole('option', { name: /Contractors/ }))

    // Assert
    expect(await dialog.findByText('Available: 612,682.75 GBP')).toBeDefined()
    expect(dialog.queryByRole('radio', { checked: true })).toBeNull()
    expect(dialog.getByRole('radio', { name: /^Vendors/ })).toBeDefined()
  })

  it.each([
    [
      'a parent its sub-account’s accounts',
      BETA,
      BETA_OPERATIONS,
      'Sub-accounts',
      /^Gamma Services · Client funds.*7931 24$/,
    ],
    [
      'a sub-account its parent’s accounts',
      GAMMA,
      GAMMA_OPERATING,
      'Parent entity',
      /^Beta Industries · Payroll.*7902 66$/,
    ],
  ])('offers %s', async (_whose, entityId, accountId, group, name) => {
    // Arrange
    const { openTransfer } = setup(<Account entityId={entityId} accountId={accountId} />)

    // Act
    const dialog = await openTransfer()

    // Assert
    const related = within(dialog.getByRole('group', { name: group }))
    expect(related.getAllByRole('radio')).toHaveLength(2)
    expect(related.getByRole('radio', { name })).toBeDefined()
  })

  it('shows accounts the user’s role can’t pay into, disabled, saying why (user decision)', async () => {
    // Arrange
    await setRole(GAMMA, 'viewer')
    const { openTransfer } = setup(<Account entityId={BETA} accountId={BETA_OPERATIONS} />)

    // Act
    const dialog = await openTransfer()

    // Assert
    const operating = dialog.getByRole('radio', { name: /^Gamma Services · Operating/ })
    expect(operating.getAttribute('aria-disabled')).toBe('true')
    expect(dialog.getAllByText('Your role (Viewer) can’t make payments.')).toHaveLength(2)
  })

  it('says so when an entity has nowhere to transfer to', async () => {
    // Arrange
    const { openTransfer } = setup(<Account entityId={THETA} accountId={THETA_MAIN} />)

    // Act
    const dialog = await openTransfer()

    // Assert
    expect(dialog.getByText('No other accounts in Theta Group')).toBeDefined()
    expect(dialog.queryByRole('radio')).toBeNull()
  })

  it('keeps failing accounts to the dialog, with a way to try again', async () => {
    // Arrange: Gamma's accounts fail, Beta's are already there.
    server.use(
      http.get(api(endpoints.entityAccounts.path), ({ params }) =>
        params.id === GAMMA ? unavailable('Down') : undefined,
      ),
    )
    const { user } = setup(<Account entityId={BETA} accountId={BETA_OPERATIONS} />)

    // Act
    await user.click(await screen.findByRole('button', { name: 'Transfer' }))

    // Assert
    const dialog = within(await screen.findByRole('dialog', { name: 'Internal transfer' }))
    expect((await dialog.findByRole('alert')).textContent).toBe('We couldn’t load the accounts.Retry')
  })
})

describe('A transfer in the account’s ledger', () => {
  it('shows at once as Saving…, with the balances unchanged', async () => {
    // Arrange
    holdTransfer()
    const { openTransfer, fillIn, submit, transferRows, availableGbp } = setup()
    const dialog = await openTransfer()
    await fillIn(dialog)

    // Act
    await submit(dialog)

    // Assert
    await waitFor(async () => expect(await transferRows()).toHaveLength(1))
    expect((await transferRows())[0]).toEqual({
      Date: 'Just now',
      Description: 'Transfer to ContractorsSaving…',
      Reference: 'January float',
      Amount: '−25,000.00GBP',
    })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(availableGbp()).toBe('973,698.16')
  })

  it('once saved, is a line of the ledger, with the new balance', async () => {
    // Arrange
    const { openTransfer, fillIn, submit, transferRows, availableGbp } = setup()
    const dialog = await openTransfer()
    await fillIn(dialog)

    // Act
    await submit(dialog)

    // Assert
    await waitFor(() => expect(availableGbp()).toBe('948,698.16'))
    const rows = await transferRows()
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      Description: 'Transfer to Contractors',
      Type: 'Internal transfer',
      Amount: '−25,000.00GBP',
    })
    expect(await screen.findByText('Transfer to Contractors, 25,000.00 GBP')).toBeDefined()
  })

  it('once saved, keeps its line while the ledger is asked for again', async () => {
    // Arrange: the ledger never comes back after the transfer.
    const { openTransfer, fillIn, submit, transactions, transferRows } = setup()
    await transactions()
    const dialog = await openTransfer()
    await fillIn(dialog)
    server.use(http.get(api(endpoints.entityTransactions.path), () => delay('infinite')))

    // Act
    await submit(dialog)

    // Assert
    expect(await screen.findByText('Transfer made')).toBeDefined()
    await waitFor(async () => expect((await transferRows())[0]?.Type).toBe('Internal transfer'))
    expect(await transferRows()).toHaveLength(1)
  })

  it('a failed one stays as Not saved, and says nothing was moved', async () => {
    // Arrange
    failTransfer()
    const { openTransfer, fillIn, submit, transactions, transferRows, availableGbp } = setup()
    const dialog = await openTransfer()
    await fillIn(dialog)

    // Act
    await submit(dialog)

    // Assert
    expect(await screen.findByText('Transfer not made')).toBeDefined()
    expect(screen.getByText('Nothing was moved. Try again.')).toBeDefined()
    expect((await transferRows())[0].Description).toBe('Transfer to ContractorsNot savedRetryDismiss')
    expect(availableGbp()).toBe('973,698.16')
    await expectNoAxeViolations(await transactions())
  })

  it('Retry sends the same transfer again, and it moves once', async () => {
    // Arrange
    const keys: (string | null)[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith(endpoints.internalTransfer.path)) keys.push(request.headers.get('Idempotency-Key'))
    })
    failTransfer()
    const { user, openTransfer, fillIn, submit, transferRows, availableGbp } = setup()
    const dialog = await openTransfer()
    await fillIn(dialog)
    await submit(dialog)

    // Act
    await user.click(await screen.findByRole('button', { name: 'Retry: Transfer to Contractors' }))

    // Assert
    await waitFor(() => expect(availableGbp()).toBe('948,698.16'))
    expect(await transferRows()).toHaveLength(1)
    expect(keys).toHaveLength(2)
    expect(keys[1]).toBe(keys[0])
    server.events.removeAllListeners()
  })

  it('Dismiss removes it, and focus goes to the panel’s heading rather than nowhere', async () => {
    // Arrange
    failTransfer()
    const { user, openTransfer, fillIn, submit, transferRows } = setup()
    const dialog = await openTransfer()
    await fillIn(dialog)
    await submit(dialog)

    // Act
    await user.click(await screen.findByRole('button', { name: 'Dismiss: Transfer to Contractors' }))

    // Assert
    await waitFor(async () => expect(await transferRows()).toHaveLength(0))
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Transactions in Vendors' }))
  })

  it('one the server turned down says why, and offers no Retry, which would get the same answer', async () => {
    // Arrange: the role changes while the dialog is open.
    const { openTransfer, fillIn, submit } = setup()
    const dialog = await openTransfer()
    await fillIn(dialog)
    await setRole(ACME, 'viewer')

    // Act
    await submit(dialog)

    // Assert
    expect(await screen.findByText('Your role (Viewer) can’t make payments.')).toBeDefined()
    expect(await screen.findByRole('button', { name: 'Dismiss: Transfer to Contractors' })).toBeDefined()
    expect(screen.queryByRole('button', { name: /^Retry/ })).toBeNull()
  })

  it('one whose first send is still running never says nothing was moved, and offers Retry', async () => {
    // Arrange
    server.use(http.post(api(endpoints.internalTransfer.path), () => problem('idempotency_key_in_use'), { once: true }))
    const { openTransfer, fillIn, submit } = setup()
    const dialog = await openTransfer()
    await fillIn(dialog)

    // Act
    await submit(dialog)

    // Assert
    expect(await screen.findByText('This transfer is still going through')).toBeDefined()
    expect(screen.getByText('Try again in a moment.')).toBeDefined()
    expect(screen.queryByText('Transfer not made')).toBeNull()
    expect(await screen.findByRole('button', { name: 'Retry: Transfer to Contractors' })).toBeDefined()
  })

  it('a first transaction takes the place of “No transactions yet”', async () => {
    // Arrange: Theta has nothing to send, so its one line is a transfer that failed.
    server.use(
      http.get(api(endpoints.entityTransactions.path), () =>
        HttpResponse.json({ items: [], page: 1, pageSize: 25, total: 0 }),
      ),
    )
    failTransfer()
    const { openTransfer, fillIn, submit } = setup()
    const dialog = await openTransfer()
    await fillIn(dialog)

    // Act
    await submit(dialog)

    // Assert
    expect(await screen.findByText('Not saved')).toBeDefined()
    expect(screen.queryByText('No transactions yet')).toBeNull()
  })

  it('sent from another account, opens that account’s page', async () => {
    // Arrange
    const { user, openTransfer, fillIn, submit } = setup()
    const dialog = await openTransfer()
    await user.click(dialog.getByRole('combobox', { name: 'From' }))
    await user.click(await screen.findByRole('option', { name: /Contractors/ }))
    await fillIn(dialog, { to: /^Clients/ })

    // Act
    await submit(dialog)

    // Assert
    expect(await screen.findByText(`Page at /entities/${ACME}/accounts/${CONTRACTORS}`)).toBeDefined()
    expect(await screen.findByText('Transfer made')).toBeDefined()
  })
})

describe('Internal transfer from the dashboard', () => {
  it('opens from New payment, on the first account, then opens that account’s page (user decision)', async () => {
    // Arrange
    const { openFromMenu, fillIn, submit } = setup(<Dashboard />)
    const dialog = await openFromMenu()
    await fillIn(dialog)

    // Act
    await submit(dialog)

    // Assert
    expect(await screen.findByText(`Page at /entities/${ACME}/accounts/${VENDORS}`)).toBeDefined()
    expect(await screen.findByText('Transfer made')).toBeDefined()
  })

  it('closed without sending, gives focus back to New payment', async () => {
    // Arrange
    const { user, openFromMenu } = setup(<Dashboard />)
    await openFromMenu()

    // Act
    await user.keyboard('{Escape}')

    // Assert
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'New payment' })))
  })
})
