import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { apiClient } from '@/web/api/client'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { ACME, DELTA, EPSILON } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { rejectRequest } from '@/test/reject-request'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { EntityAccess } from '@/web/components/access'
import { Toaster } from '@/web/components/toaster'
import { AccountsPage } from './accounts-page'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

/** The page as its route shows it: the search in the address, changed by the page. */
function Accounts({ entityId }: { entityId: string }) {
  const [typed, setTyped] = useState('')

  return <AccountsPage entityId={entityId} typed={typed} onType={setTyped} />
}

// As the entity layout draws it: inside the entity's access.
const renderPage = (entityId = ACME) =>
  renderApp(
    <>
      <EntityAccess entityId={entityId}>
        <Accounts entityId={entityId} />
      </EntityAccess>
      <Toaster />
    </>,
  )

const cardNames = () => screen.getAllByRole('article').map((card) => within(card).getByRole('heading').textContent)

const accountCard = (name: string) => screen.findByRole('article', { name })

const search = () => screen.getByRole('searchbox', { name: 'Search accounts or IBANs' })

describe('Accounts page (canvas Accounts)', () => {
  it('shows each account and the request still in review, with the counts and total', async () => {
    // Act
    const { container } = renderPage()

    // Assert
    await accountCard('Clients')
    expect(screen.getByText('3 accounts · 1 request in review')).toBeDefined()
    expect(await screen.findByText('4,103,571.70 GBP')).toBeDefined()
    const treasury = within(await screen.findByRole('article', { name: 'Treasury, pending' }))
    expect(treasury.getByText('Pending')).toBeDefined()
    expect(treasury.getByText(/^Virtual IBAN requested by Andrew Mensah on \d\d\/\d\d\/\d\d\./)).toBeDefined()
    await expectNoAxeViolations(container)
  })

  it('keeps a rejected request, with compliance’s reason, and no longer counts it in review', async () => {
    // Arrange
    rejectRequest('viban-treasury', 'Tell us where the reserves come from, then ask again.')

    // Act
    const { container } = renderPage()

    // Assert
    const treasury = within(await screen.findByRole('article', { name: 'Treasury, rejected' }))
    expect(treasury.getByText('Rejected')).toBeDefined()
    expect(
      treasury.getByText('Compliance’s reason: Tell us where the reserves come from, then ask again.'),
    ).toBeDefined()
    expect(treasury.queryByText(/in review|usually reviews/)).toBeNull()
    expect(screen.getByText('3 accounts · 0 requests in review')).toBeDefined()
    await expectNoAxeViolations(container)
  })

  it('names each card while it loads: the accounts, then the requests', async () => {
    // Arrange: neither list arrives.
    server.use(
      http.get(api(endpoints.entityAccounts.path), () => delay('infinite')),
      http.get(api(endpoints.virtualIbanRequests.path), () => delay('infinite')),
    )

    // Act
    renderPage()

    // Assert
    for (const name of ['Account 1 of 3', 'Account 2 of 3', 'Account 3 of 3', 'Account request 1 of 1']) {
      expect((await screen.findByRole('region', { name })).getAttribute('aria-busy')).toBe('true')
    }
  })

  it('finds an account by its name', async () => {
    // Arrange
    renderPage()
    await accountCard('Clients')

    // Act
    await userEvent.type(search(), 'contr')

    // Assert
    expect(cardNames()).toEqual(['Contractors'])
  })

  it('finds an account by a piece of its IBAN, spaces and all', async () => {
    // Arrange
    renderPage()
    await accountCard('Clients')

    // Act
    await userEvent.type(search(), '7892 56')

    // Assert
    expect(cardNames()).toEqual(['Clients'])
  })

  it('is disabled for an Approver too: Administrators only', async () => {
    // Arrange
    await apiClient.send(endpoints.updateDemoSettings, { role: { entityId: ACME, role: 'Approver' } })

    // Act
    renderPage()

    // Assert
    const button = await screen.findByRole('button', {
      name: 'Request virtual IBAN',
      description: 'Your role (Approver) can’t request virtual IBANs.',
    })
    expect(button.getAttribute('aria-disabled')).toBe('true')
  })

  it('says when nothing matches', async () => {
    // Arrange
    renderPage()
    await accountCard('Clients')

    // Act
    await userEvent.type(search(), 'zzz')

    // Assert
    expect(screen.queryAllByRole('article')).toEqual([])
    expect(screen.getByText('No accounts match “zzz”.')).toBeDefined()
  })

  it('keeps a failing card to itself, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityAccounts.path), () => unavailable('Down')))

    // Act
    renderPage()

    // Assert
    expect((await screen.findAllByRole('alert'))[0].textContent).toMatch(/^We couldn’t load this account\.Retry$/)
    expect(await screen.findByRole('article', { name: 'Treasury, pending' })).toBeDefined()
  })

  it('shows the counts at once, while the accounts are still on their way', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityAccounts.path), () => delay('infinite')))

    // Act
    renderPage()

    // Assert
    expect(await screen.findByText('3 accounts · 1 request in review')).toBeDefined()
    expect(await screen.findByRole('article', { name: 'Treasury, pending' })).toBeDefined()
    expect(screen.queryByRole('article', { name: 'Vendors' })).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('Request virtual IBAN (canvas Accounts, dialog)', () => {
  it('sends the request, and the new account waits as Pending', async () => {
    // Arrange
    renderPage()
    await accountCard('Clients')
    await userEvent.click(screen.getByRole('button', { name: 'Request virtual IBAN' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Request a virtual IBAN' }))

    // Act
    await userEvent.type(dialog.getByRole('textbox', { name: 'Account name' }), 'Payroll')
    await userEvent.click(dialog.getByRole('combobox', { name: 'What it’s for' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Paying staff salaries' }))
    await userEvent.click(dialog.getByRole('button', { name: 'Send request' }))

    // Assert
    expect(await screen.findByRole('article', { name: 'Payroll, pending' })).toBeDefined()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(await screen.findByText('3 accounts · 2 requests in review')).toBeDefined()
  })

  it('sent again after its answer was lost, the request is recorded once', async () => {
    // Arrange: the first send reaches the server and is saved, but its answer never arrives.
    server.use(
      http.post(
        api('/entities/:id/virtual-iban-requests'),
        async ({ request }) => {
          await fetch(request)

          return unavailable('The connection dropped')
        },
        { once: true },
      ),
    )

    renderPage()
    await accountCard('Clients')
    await userEvent.click(screen.getByRole('button', { name: 'Request virtual IBAN' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Request a virtual IBAN' }))

    await userEvent.type(dialog.getByRole('textbox', { name: 'Account name' }), 'Payroll')
    await userEvent.click(dialog.getByRole('combobox', { name: 'What it’s for' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Paying staff salaries' }))
    await userEvent.click(dialog.getByRole('button', { name: 'Send request' }))
    await screen.findByText('We couldn’t send the request. Try again.')

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Send request' }))

    // Assert
    expect(await screen.findByRole('article', { name: 'Payroll, pending' })).toBeDefined()
    expect(screen.getAllByRole('article', { name: 'Payroll, pending' })).toHaveLength(1)
  })

  it('asks for what’s missing before sending', async () => {
    // Arrange
    renderPage()
    await accountCard('Clients')
    await userEvent.click(screen.getByRole('button', { name: 'Request virtual IBAN' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Request a virtual IBAN' }))

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Send request' }))

    // Assert
    expect(await dialog.findByText('Enter a name for the account')).toBeDefined()
    expect(dialog.getByText('Choose what it’s for')).toBeDefined()
    expect(dialog.getByRole('combobox', { name: 'Default currency' }).textContent).toMatch(/^GBP · Pound sterling/)
  })

  it('is disabled for a role that can’t request one, saying why', async () => {
    // Act
    renderPage(EPSILON)

    // Assert
    const button = await screen.findByRole('button', {
      name: 'Request virtual IBAN',
      description: 'Your role (Viewer) can’t request virtual IBANs.',
    })
    expect(button.getAttribute('aria-disabled')).toBe('true')
  })

  it('isn’t offered on an inactive entity', async () => {
    // Act
    renderPage(DELTA)

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Accounts' })
    expect(screen.queryByRole('button', { name: 'Request virtual IBAN' })).toBeNull()
  })
})
