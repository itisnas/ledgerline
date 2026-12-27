import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { write } from '@/server/store/db'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { rejectRequest } from '@/test/reject-request'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { Toaster } from '@/web/components/toaster'
import { RequestsPage } from './requests-page'
import type { RequestsSearch } from './requests-search'

const REASON = 'Payroll needs its own signatory list.'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

/** The page as its route shows it: the tab in the address, changed by the page. */
function Requests({ initial }: { initial: RequestsSearch }) {
  const [search, setSearch] = useState(initial)

  return <RequestsPage search={search} onSearch={setSearch} />
}

const renderRequests = (initial: RequestsSearch = {}) =>
  renderApp(
    <>
      <Requests initial={initial} />
      <Toaster />
    </>,
  )

const table = (name = 'Sub-accounts') => screen.findByRole('table', { name })
const row = async (name: string) => within(await screen.findByRole('row', { name: new RegExp(name) }))
const cells = async (name: string) => (await row(name)).getAllByRole('cell').map((cell) => cell.textContent)
const button = (name: string) => screen.findByRole('button', { name })
const tabs = () => screen.getAllByRole('tab').map((tab) => tab.textContent)
const openReject = async (name: string) => {
  await userEvent.click(await button(`Reject… ${name}`))

  return within(await screen.findByRole('region', { name: `Reject “${name}”` }))
}

/** Holds the server's answer to `path` until the returned function is called. */
function holdAnswerTo(path: string) {
  let answer = () => {}
  const held = new Promise<void>((resolve) => {
    answer = resolve
  })
  server.use(http.post(api(path), () => held))

  return answer
}

const reject = async (name: string) => {
  const card = await openReject(name)
  await userEvent.type(card.getByRole('textbox', { name: 'Reason for the client' }), REASON)
  await userEvent.click(card.getByRole('button', { name: 'Reject request' }))

  return card
}

describe('Sub-account requests (canvas CmpRequests)', () => {
  it('has no accessibility violations, with a rejection open too', async () => {
    // Arrange
    const { container } = renderRequests()

    // Act
    await openReject('Beta Payroll')

    // Assert
    await expectNoAxeViolations(container)
  })

  it('while loading, shows the tabs without counts and a busy panel named after its tab', async () => {
    // Arrange: the requests never arrive.
    server.use(http.get(api(endpoints.complianceRequests.path), () => delay('infinite')))

    // Act
    renderRequests()

    // Assert
    expect(await screen.findAllByRole('tab')).toHaveLength(2)
    expect(tabs()).toEqual(['Sub-accounts', 'Virtual IBANs'])
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByRole('region', { name: 'Sub-accounts' }).getAttribute('aria-busy')).toBe('true')
  })

  it('says so when the requests can’t load, and Retry brings them', async () => {
    // Arrange
    server.use(http.get(api(endpoints.complianceRequests.path), () => unavailable('Service unavailable')))
    renderRequests()
    const retry = await screen.findByRole('button', { name: 'Retry' })
    server.resetHandlers()

    // Act
    await userEvent.click(retry)

    // Assert
    expect(await table()).toBeTruthy()
  })

  it('lists the sub-accounts asked for, newest first, with how many wait on each tab', async () => {
    // Act
    renderRequests()

    // Assert
    const rows = within(await table())
      .getAllByRole('row')
      .slice(1)
    expect(rows.map((each) => within(each).getAllByRole('cell')[2].textContent)).toEqual([
      'Beta Payroll',
      'Acme Europe',
    ])
    expect((await cells('Beta Payroll')).slice(1, 7)).toEqual([
      'Beta Industries',
      'Beta Payroll',
      'Payroll',
      'GBP',
      'Andrew Mensah',
      'Pending',
    ])
    expect(tabs()).toEqual(['Sub-accounts2', 'Virtual IBANs1'])
  })

  it('lists virtual IBANs on their own tab', async () => {
    // Arrange
    renderRequests()
    await table()

    // Act
    await userEvent.click(screen.getByRole('tab', { name: /Virtual IBANs/ }))

    // Assert
    expect(within(await table('Virtual IBANs')).getAllByRole('row')).toHaveLength(2)
    expect((await cells('Treasury')).slice(1, 3)).toEqual(['Acme Corp', 'Treasury'])
  })

  it('says so when a tab has no requests', async () => {
    // Arrange
    write((db) => {
      db.virtualIbanRequests = []
    })

    // Act
    renderRequests({ tab: 'virtual-ibans' })

    // Assert
    expect(await screen.findByText('No virtual IBANs asked for.')).toBeTruthy()
  })

  it('keeps a decided request in the table, with its status and nothing left to decide', async () => {
    // Arrange
    rejectRequest('sub-beta-payroll', REASON)

    // Act
    renderRequests()

    // Assert
    expect((await cells('Beta Payroll')).slice(6)).toEqual(['Rejected', ''])
    expect(tabs()).toEqual(['Sub-accounts1', 'Virtual IBANs1'])
  })
})

describe('approving a request', () => {
  it.each([
    ['sub-accounts', 'Beta Payroll', 'Sub-account Beta Payroll is now active', ['Sub-accounts1', 'Virtual IBANs1']],
    ['virtual-ibans', 'Treasury', 'Virtual IBAN Treasury is now active', ['Sub-accounts2', 'Virtual IBANs0']],
  ] as const)('on %s, makes %s Active and says so', async (tab, name, said, counts) => {
    // Arrange
    renderRequests({ tab })

    // Act
    await userEvent.click(await button(`Approve ${name}`))

    // Assert
    expect(await screen.findByText(said)).toBeTruthy()
    await waitFor(async () => expect((await cells(name)).slice(6)).toEqual(['Active', '']))
    expect(tabs()).toEqual(counts)
  })

  it('moves the keyboard to the tab’s panel, as the button is gone', async () => {
    // Arrange
    renderRequests()

    // Act
    await userEvent.click(await button('Approve Beta Payroll'))

    // Assert
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('tabpanel')))
  })

  it('leaves the keyboard where it is when they have moved on to another request', async () => {
    // Arrange: the approval is answered only once they are typing.
    const answer = holdAnswerTo(endpoints.approveRequest.path)
    renderRequests()
    await userEvent.click(await button('Approve Beta Payroll'))
    const card = await openReject('Acme Europe')

    // Act
    answer()

    // Assert
    expect(await screen.findByText('Sub-account Beta Payroll is now active')).toBeTruthy()
    expect(document.activeElement).toBe(card.getByRole('textbox', { name: 'Reason for the client' }))
  })

  it('says when it fails, and leaves the request to be decided', async () => {
    // Arrange
    server.use(http.post(api(endpoints.approveRequest.path), () => unavailable('Service unavailable')))
    renderRequests()

    // Act
    await userEvent.click(await button('Approve Beta Payroll'))

    // Assert
    expect(await screen.findByText('We couldn’t approve Beta Payroll. Try again.')).toBeTruthy()
    expect(await button('Approve Beta Payroll')).toBeTruthy()
  })

  it('shows a colleague’s decision when they got there first', async () => {
    // Arrange
    renderRequests()
    const approve = await button('Approve Beta Payroll')
    rejectRequest('sub-beta-payroll', REASON)

    // Act
    await userEvent.click(approve)

    // Assert
    await waitFor(async () => expect((await cells('Beta Payroll')).slice(6)).toEqual(['Rejected', '']))
    expect(document.activeElement).toBe(screen.getByRole('tabpanel'))
  })
})

describe('rejecting a request', () => {
  it('asks for a reason in a card under the table, ready to type, and says who will read it', async () => {
    // Arrange
    renderRequests()

    // Act
    const card = await openReject('Beta Payroll')

    // Assert
    const reason = card.getByRole('textbox', { name: 'Reason for the client' })
    expect(document.activeElement).toBe(reason)
    expect(card.getByText('Shown to Beta Industries with the request.')).toBeTruthy()
  })

  it('needs a reason', async () => {
    // Arrange
    renderRequests()
    const card = await openReject('Beta Payroll')

    // Act
    await userEvent.click(card.getByRole('button', { name: 'Reject request' }))

    // Assert
    expect(await card.findByText('Explain the decision to the client.')).toBeTruthy()
  })

  it('marks the request Rejected, closes the card and gives the client the reason', async () => {
    // Arrange
    renderRequests()
    const card = await openReject('Beta Payroll')
    await userEvent.type(card.getByRole('textbox', { name: 'Reason for the client' }), REASON)

    // Act
    await userEvent.click(card.getByRole('button', { name: 'Reject request' }))

    // Assert
    expect(await screen.findByText('Sub-account Beta Payroll rejected')).toBeTruthy()
    await waitFor(async () => expect((await cells('Beta Payroll')).slice(6)).toEqual(['Rejected', '']))
    expect(screen.queryByRole('region', { name: 'Reject “Beta Payroll”' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('tabpanel'))
    const requests = await apiClient.get(endpoints.complianceRequests)
    expect(requests.find(({ name }) => name === 'Beta Payroll')?.rejectionReason).toBe(REASON)
  })

  it('Cancel closes the card and returns to the button that opened it', async () => {
    // Arrange
    renderRequests()
    const card = await openReject('Beta Payroll')

    // Act
    await userEvent.click(card.getByRole('button', { name: 'Cancel' }))

    // Assert
    expect(screen.queryByRole('region', { name: 'Reject “Beta Payroll”' })).toBeNull()
    expect(document.activeElement).toBe(await button('Reject… Beta Payroll'))
  })

  it('starts afresh for another request', async () => {
    // Arrange
    renderRequests()
    const first = await openReject('Beta Payroll')
    await userEvent.type(first.getByRole('textbox', { name: 'Reason for the client' }), REASON)

    // Act
    const second = await openReject('Acme Europe')

    // Assert
    expect(second.getByRole<HTMLTextAreaElement>('textbox', { name: 'Reason for the client' }).value).toBe('')
    expect(screen.queryByRole('region', { name: 'Reject “Beta Payroll”' })).toBeNull()
  })

  it('keeps the card and its reason when it fails', async () => {
    // Arrange
    server.use(http.post(api(endpoints.rejectRequest.path), () => unavailable('Service unavailable')))
    renderRequests()
    const card = await openReject('Beta Payroll')
    const reason = card.getByRole<HTMLTextAreaElement>('textbox', { name: 'Reason for the client' })
    await userEvent.type(reason, REASON)

    // Act
    await userEvent.click(card.getByRole('button', { name: 'Reject request' }))

    // Assert
    expect(await screen.findByText('We couldn’t reject Beta Payroll. Try again.')).toBeTruthy()
    expect(reason.value).toBe(REASON)
  })

  it('leaves the card of another request open, and what is typed in it', async () => {
    // Arrange: the first rejection is answered only once they are typing the next.
    const answer = holdAnswerTo(endpoints.rejectRequest.path)
    renderRequests()
    await reject('Beta Payroll')
    const next = await openReject('Acme Europe')
    const reason = next.getByRole<HTMLTextAreaElement>('textbox', { name: 'Reason for the client' })
    await userEvent.type(reason, 'Which company')

    // Act
    answer()

    // Assert
    expect(await screen.findByText('Sub-account Beta Payroll rejected')).toBeTruthy()
    await waitFor(async () => expect((await cells('Beta Payroll')).slice(6)).toEqual(['Rejected', '']))
    expect(document.activeElement).toBe(reason)
    expect(reason.value).toBe('Which company')
  })

  it('lets nothing else decide or cancel it while it is being sent', async () => {
    // Arrange
    holdAnswerTo(endpoints.rejectRequest.path)
    renderRequests()

    // Act
    const card = await reject('Beta Payroll')

    // Assert
    expect((await button('Approve Beta Payroll')).getAttribute('aria-disabled')).toBe('true')
    expect(card.getByRole('button', { name: 'Cancel' })).toHaveProperty('disabled', true)
    expect((await button('Approve Acme Europe')).getAttribute('aria-disabled')).not.toBe('true')
  })

  it('closes the card when a colleague got there first, and shows their decision', async () => {
    // Arrange
    renderRequests()
    const card = await openReject('Beta Payroll')
    await userEvent.type(card.getByRole('textbox', { name: 'Reason for the client' }), REASON)
    await apiClient.send(endpoints.approveRequest, undefined, { params: { id: 'sub-beta-payroll' } })

    // Act
    await userEvent.click(card.getByRole('button', { name: 'Reject request' }))

    // Assert
    await waitFor(async () => expect((await cells('Beta Payroll')).slice(6)).toEqual(['Active', '']))
    expect(screen.queryByRole('region', { name: 'Reject “Beta Payroll”' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('tabpanel'))
  })
})
