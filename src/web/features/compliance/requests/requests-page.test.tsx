import { screen, waitFor, within } from '@testing-library/react'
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
import { tableRows } from '@/test/table-rows'
import { apiClient } from '@/web/api/client'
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

/** Holds the server's answer to `path` until the returned function is called. */
function holdAnswerTo(path: string) {
  let answer = () => {}
  const held = new Promise<void>((resolve) => {
    answer = resolve
  })
  server.use(http.post(api(path), () => held))

  return answer
}

function setup(initial: RequestsSearch = {}) {
  const { user, container } = renderApp(<Requests initial={initial} />)

  const table = (name = 'Sub-accounts') => screen.findByRole('table', { name })
  const rowText = async (name: string) =>
    tableRows(await screen.findByRole('table')).find((each) => each['Requested name'] === name)
  const button = (name: string) => screen.findByRole('button', { name })
  const tabs = () => screen.getAllByRole('tab').map((tab) => tab.textContent)

  const approve = async (name: string) => user.click(await button(`Approve ${name}`))
  const openReject = async (name: string) => {
    await user.click(await button(`Reject… ${name}`))

    return within(await screen.findByRole('region', { name: `Reject “${name}”` }))
  }
  const reject = async (name: string) => {
    const card = await openReject(name)
    await user.type(card.getByRole('textbox', { name: 'Reason for the client' }), REASON)
    await user.click(card.getByRole('button', { name: 'Reject request' }))

    return card
  }

  return { user, container, table, rowText, button, tabs, approve, openReject, reject }
}

describe('Sub-account requests (canvas CmpRequests)', () => {
  it('has no accessibility violations, with a rejection open too', async () => {
    // Arrange
    const { container, openReject } = setup()

    // Act
    await openReject('Beta Payroll')

    // Assert
    await expectNoAxeViolations(container)
  })

  it('while loading, shows the tabs without counts and a busy panel named after its tab', async () => {
    // Arrange: the requests never arrive.
    server.use(http.get(api(endpoints.complianceRequests.path), () => delay('infinite')))

    // Act
    const { tabs } = setup()

    // Assert
    expect(await screen.findAllByRole('tab')).toHaveLength(2)
    expect(tabs()).toEqual(['Sub-accounts', 'Virtual IBANs'])
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByRole('region', { name: 'Sub-accounts' }).getAttribute('aria-busy')).toBe('true')
  })

  it('says so when the requests can’t load, and Retry brings them', async () => {
    // Arrange
    server.use(http.get(api(endpoints.complianceRequests.path), () => unavailable('Service unavailable')))
    const { user, table } = setup()
    const retry = await screen.findByRole('button', { name: 'Retry' })
    server.resetHandlers()

    // Act
    await user.click(retry)

    // Assert
    expect(await table()).toBeTruthy()
  })

  it('lists the sub-accounts asked for, newest first, with how many wait on each tab', async () => {
    // Act
    const { table, tabs } = setup()

    // Assert
    const rows = tableRows(await table())
    expect(rows.map((each) => each['Requested name'])).toEqual(['Beta Payroll', 'Acme Europe'])
    expect(rows[0]).toMatchObject({
      'Parent entity': 'Beta Industries',
      Purpose: 'Payroll',
      Currency: 'GBP',
      Requester: 'Andrew Mensah',
      Status: 'Pending',
    })
    expect(tabs()).toEqual(['Sub-accounts2', 'Virtual IBANs1'])
  })

  it('lists virtual IBANs on their own tab', async () => {
    // Arrange
    const { user, table } = setup()
    await table()

    // Act
    await user.click(screen.getByRole('tab', { name: /Virtual IBANs/ }))

    // Assert
    const rows = tableRows(await table('Virtual IBANs'))
    expect(rows).toEqual([
      expect.objectContaining({
        'Parent entity': 'Acme Corp',
        'Requested name': 'Treasury',
        Purpose: 'Treasury and reserves',
      }),
    ])
  })

  it('says so when a tab has no requests', async () => {
    // Arrange
    write((db) => {
      db.virtualIbanRequests = []
    })

    // Act
    setup({ tab: 'virtual-ibans' })

    // Assert
    expect(await screen.findByText('No virtual IBANs asked for.')).toBeTruthy()
  })

  it('keeps a decided request in the table, with its status and nothing left to decide', async () => {
    // Arrange
    rejectRequest('sub-beta-payroll', REASON)

    // Act
    const { rowText, tabs } = setup()

    // Assert
    expect(await rowText('Beta Payroll')).toMatchObject({ Status: 'Rejected', Actions: '' })
    expect(tabs()).toEqual(['Sub-accounts1', 'Virtual IBANs1'])
  })
})

describe('approving a request', () => {
  it.each([
    ['sub-accounts', 'Beta Payroll', 'Sub-account Beta Payroll is now active', ['Sub-accounts1', 'Virtual IBANs1']],
    ['virtual-ibans', 'Treasury', 'Virtual IBAN Treasury is now active', ['Sub-accounts2', 'Virtual IBANs0']],
  ] as const)('on %s, makes %s Active and says so', async (tab, name, said, counts) => {
    // Arrange
    const { rowText, tabs, approve } = setup({ tab })

    // Act
    await approve(name)

    // Assert
    expect(await screen.findByText(said)).toBeTruthy()
    await waitFor(async () => expect(await rowText(name)).toMatchObject({ Status: 'Active', Actions: '' }))
    expect(tabs()).toEqual(counts)
  })

  it('moves the keyboard to the tab’s panel, as the button is gone', async () => {
    // Arrange
    const { approve } = setup()

    // Act
    await approve('Beta Payroll')

    // Assert
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('tabpanel')))
  })

  it('leaves the keyboard where it is when they have moved on to another request', async () => {
    // Arrange: the approval is answered only once they are typing.
    const answer = holdAnswerTo(endpoints.approveRequest.path)
    const { approve, openReject } = setup()
    await approve('Beta Payroll')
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
    const { button, approve } = setup()

    // Act
    await approve('Beta Payroll')

    // Assert
    expect(await screen.findByText('We couldn’t approve Beta Payroll. Try again.')).toBeTruthy()
    expect(await button('Approve Beta Payroll')).toBeTruthy()
  })

  it('shows a colleague’s decision when they got there first', async () => {
    // Arrange
    const { user, rowText, button } = setup()
    const approve = await button('Approve Beta Payroll')
    rejectRequest('sub-beta-payroll', REASON)

    // Act
    await user.click(approve)

    // Assert
    await waitFor(async () => expect(await rowText('Beta Payroll')).toMatchObject({ Status: 'Rejected', Actions: '' }))
    expect(document.activeElement).toBe(screen.getByRole('tabpanel'))
  })
})

describe('rejecting a request', () => {
  it('asks for a reason in a card under the table, ready to type, and says who will read it', async () => {
    // Arrange
    const { openReject } = setup()

    // Act
    const card = await openReject('Beta Payroll')

    // Assert
    const reason = card.getByRole('textbox', { name: 'Reason for the client' })
    expect(document.activeElement).toBe(reason)
    expect(card.getByText('Shown to Beta Industries with the request.')).toBeTruthy()
  })

  it('needs a reason', async () => {
    // Arrange
    const { user, openReject } = setup()
    const card = await openReject('Beta Payroll')

    // Act
    await user.click(card.getByRole('button', { name: 'Reject request' }))

    // Assert
    expect(await card.findByText('Explain the decision to the client.')).toBeTruthy()
  })

  it('marks the request Rejected, closes the card and gives the client the reason', async () => {
    // Arrange
    const { user, rowText, openReject } = setup()
    const card = await openReject('Beta Payroll')
    await user.type(card.getByRole('textbox', { name: 'Reason for the client' }), REASON)

    // Act
    await user.click(card.getByRole('button', { name: 'Reject request' }))

    // Assert
    expect(await screen.findByText('Sub-account Beta Payroll rejected')).toBeTruthy()
    await waitFor(async () => expect(await rowText('Beta Payroll')).toMatchObject({ Status: 'Rejected', Actions: '' }))
    expect(screen.queryByRole('region', { name: 'Reject “Beta Payroll”' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('tabpanel'))
    const requests = await apiClient.get(endpoints.complianceRequests)
    expect(requests.find(({ name }) => name === 'Beta Payroll')?.rejectionReason).toBe(REASON)
  })

  it('Cancel closes the card and returns to the button that opened it', async () => {
    // Arrange
    const { user, button, openReject } = setup()
    const card = await openReject('Beta Payroll')

    // Act
    await user.click(card.getByRole('button', { name: 'Cancel' }))

    // Assert
    expect(screen.queryByRole('region', { name: 'Reject “Beta Payroll”' })).toBeNull()
    expect(document.activeElement).toBe(await button('Reject… Beta Payroll'))
  })

  it('starts afresh for another request', async () => {
    // Arrange
    const { user, openReject } = setup()
    const first = await openReject('Beta Payroll')
    await user.type(first.getByRole('textbox', { name: 'Reason for the client' }), REASON)

    // Act
    const second = await openReject('Acme Europe')

    // Assert
    expect(second.getByRole<HTMLTextAreaElement>('textbox', { name: 'Reason for the client' }).value).toBe('')
    expect(screen.queryByRole('region', { name: 'Reject “Beta Payroll”' })).toBeNull()
  })

  it('keeps the card and its reason when it fails', async () => {
    // Arrange
    server.use(http.post(api(endpoints.rejectRequest.path), () => unavailable('Service unavailable')))
    const { user, openReject } = setup()
    const card = await openReject('Beta Payroll')
    const reason = card.getByRole<HTMLTextAreaElement>('textbox', { name: 'Reason for the client' })
    await user.type(reason, REASON)

    // Act
    await user.click(card.getByRole('button', { name: 'Reject request' }))

    // Assert
    expect(await screen.findByText('We couldn’t reject Beta Payroll. Try again.')).toBeTruthy()
    expect(reason.value).toBe(REASON)
  })

  it('leaves the card of another request open, and what is typed in it', async () => {
    // Arrange: the first rejection is answered only once they are typing the next.
    const answer = holdAnswerTo(endpoints.rejectRequest.path)
    const { user, rowText, openReject, reject } = setup()
    await reject('Beta Payroll')
    const next = await openReject('Acme Europe')
    const reason = next.getByRole<HTMLTextAreaElement>('textbox', { name: 'Reason for the client' })
    await user.type(reason, 'Which company')

    // Act
    answer()

    // Assert
    expect(await screen.findByText('Sub-account Beta Payroll rejected')).toBeTruthy()
    await waitFor(async () => expect(await rowText('Beta Payroll')).toMatchObject({ Status: 'Rejected', Actions: '' }))
    expect(document.activeElement).toBe(reason)
    expect(reason.value).toBe('Which company')
  })

  it('lets nothing else decide or cancel it while it is being sent', async () => {
    // Arrange
    holdAnswerTo(endpoints.rejectRequest.path)
    const { button, reject } = setup()

    // Act
    const card = await reject('Beta Payroll')

    // Assert
    expect((await button('Approve Beta Payroll')).getAttribute('aria-disabled')).toBe('true')
    expect(card.getByRole('button', { name: 'Cancel' })).toHaveProperty('disabled', true)
    expect((await button('Approve Acme Europe')).getAttribute('aria-disabled')).not.toBe('true')
  })

  it('closes the card when a colleague got there first, and shows their decision', async () => {
    // Arrange
    const { user, rowText, openReject } = setup()
    const card = await openReject('Beta Payroll')
    await user.type(card.getByRole('textbox', { name: 'Reason for the client' }), REASON)
    await apiClient.send(endpoints.approveRequest, undefined, { params: { id: 'sub-beta-payroll' } })

    // Act
    await user.click(card.getByRole('button', { name: 'Reject request' }))

    // Assert
    await waitFor(async () => expect(await rowText('Beta Payroll')).toMatchObject({ Status: 'Active', Actions: '' }))
    expect(screen.queryByRole('region', { name: 'Reject “Beta Payroll”' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('tabpanel'))
  })
})
