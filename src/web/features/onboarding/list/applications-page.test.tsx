import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { toast } from 'sonner'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { Toaster } from '@/web/components/toaster'
import { ApplicationsPage } from './applications-page'
import { LAMBDA, MU, THETA } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => {
  server.resetHandlers()
  vi.useRealTimers()
  // Toasts outlive the page that raised them.
  toast.dismiss()
})
beforeEach(() => reset())

const loaded = () =>
  screen
    .findByRole('heading', { level: 1, name: 'Applications' })
    .then(() => screen.findByRole('table', { name: 'Closed' }))
const card = (name: string) => screen.getByRole('article', { name })
const closedRow = (name: string) => screen.getByRole('row', { name: new RegExp(`^${name}`) })

async function openAsAndrew() {
  await signInAs(DEMO_EMAIL.andrew)
  const view = renderApp(
    <>
      <ApplicationsPage />
      <Toaster />
    </>,
  )
  await loaded()

  return view
}

describe('Applications', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = await openAsAndrew()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('sums up who each application is waiting on', async () => {
    // Act
    await openAsAndrew()

    // Assert
    const summary = within(screen.getByRole('list', { name: 'Summary' })).getAllByRole('listitem')
    expect(summary.map((item) => item.textContent)).toEqual([
      '1 needs you',
      '1 in progress',
      '1 with compliance',
      '· 4 closed',
    ])
  })

  it('puts the application waiting on Andrew first, whatever order they arrive in', async () => {
    // Arrange: the API answers with the list back to front.
    await signInAs(DEMO_EMAIL.andrew)
    const reversed = (await apiClient.get(endpoints.applications)).reverse()
    server.use(http.get(api(endpoints.applications.path), () => HttpResponse.json(reversed)))

    // Act
    renderApp(<ApplicationsPage />)
    await loaded()

    // Assert
    const open = within(screen.getByRole('region', { name: 'In progress' })).getAllByRole('article')
    expect(open.map((article) => within(article).getByRole('heading', { level: 3 }).textContent)).toEqual([
      'Lambda Pay',
      'Mu Trading',
      'Kappa Logistics',
    ])
  })

  it('Lambda Pay lists compliance’s requests in their words', async () => {
    // Act
    await openAsAndrew()

    // Assert
    const lambda = card('Lambda Pay')
    expect(within(lambda).getByText('What’s left · 2 requests')).toBeDefined()
    expect(within(lambda).getByText('“Please confirm Daniel Osei’s date of birth.”')).toBeDefined()
    expect(within(lambda).getByText('The review is paused until you send both items and resubmit.')).toBeDefined()
  })

  it('each request links to its section', async () => {
    // Arrange
    await openAsAndrew()

    // Act
    await userEvent.click(within(card('Lambda Pay')).getByRole('link', { name: 'Go to Documents' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${LAMBDA}/documents`)).toBeDefined()
  })

  it('Mu Trading shows the sections left and who hasn’t done their ID check', async () => {
    // Act
    await openAsAndrew()

    // Assert
    const mu = card('Mu Trading')
    expect(within(mu).getByText('What’s left · 5 of 7 sections')).toBeDefined()
    expect(within(mu).getByText('You and Amara Kowalski')).toBeDefined()
    expect(within(mu).getByText('5 sections to finish, and Amara hasn’t opened the ID check link yet.')).toBeDefined()
    expect(within(mu).getByText('ID checks · 1 of 4 verified')).toBeDefined()
    expect(within(mu).getByText('Link sent 12/12/26 · not opened')).toBeDefined()
  })

  it('when your own check fails, Mu Trading says to try again in Verify your identity, not to send a link', async () => {
    // Arrange
    vi.useFakeTimers({ toFake: ['Date'] })
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.updateDemoSettings, { idChecks: 'fail' })
    const answers = {
      document: 'Passport',
      front: { name: 'passport.jpg', size: 1000 },
      selfieAt: '2026-12-15T09:59:00Z',
    } as const
    await apiClient.send(endpoints.saveIdentity, answers, { params: { id: MU } })
    await apiClient.send(endpoints.submitIdentity, undefined, { params: { id: MU } })
    vi.setSystemTime(Date.now() + 15_000)

    // Act
    renderApp(<ApplicationsPage />)
    await loaded()

    // Assert
    expect(within(card('Mu Trading')).getByText('Your check failed. Try again in Verify your identity.')).toBeDefined()
  })

  it('“Continue” on a draft opens its first unfinished section', async () => {
    // Arrange
    await openAsAndrew()

    // Act
    await userEvent.click(within(card('Mu Trading')).getByRole('link', { name: 'Continue' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}/company-details`)).toBeDefined()
  })

  it('Kappa Logistics is with compliance, and says the review is running late', async () => {
    // Act
    await openAsAndrew()

    // Assert
    const kappa = card('Kappa Logistics')
    expect(within(kappa).getByText('Nothing for you to do')).toBeDefined()
    expect(
      within(kappa).getByText('Nadia Karim is reviewing it. This is taking longer than the usual 2 working days.'),
    ).toBeDefined()
    expect(within(kappa).getByText('ID checks · all verified')).toBeDefined()
  })

  it('lists closed applications with their decision and outcome', async () => {
    // Act
    await openAsAndrew()

    // Assert
    expect(within(closedRow('Theta Group')).getByText('Approved')).toBeDefined()
    expect(within(closedRow('Theta Group')).getByText('Live since 02/11/26')).toBeDefined()
    expect(within(closedRow('Nu Ventures')).getByText('Rejected')).toBeDefined()
    expect(
      within(closedRow('Nu Ventures')).getByText('We couldn’t verify the source of funds. This decision is final.'),
    ).toBeDefined()
  })

  it('an approved one opens its entity’s dashboard', async () => {
    // Arrange
    await openAsAndrew()

    // Act
    await userEvent.click(within(closedRow('Theta Group')).getByRole('link', { name: 'Open dashboard' }))

    // Assert
    expect(await screen.findByText(`Page at /entities/${THETA}`)).toBeDefined()
  })

  it('“Resend” sends the ID check link again and says where it went', async () => {
    // Arrange
    await openAsAndrew()

    // Act
    await userEvent.click(
      within(card('Mu Trading')).getByRole('button', { name: 'Resend ID check link to Amara Kowalski' }),
    )

    // Assert
    expect(await screen.findByText(/^ID check link sent to amara/)).toBeDefined()
  })

  it('shows the check finishing after “Resend”, without a refresh', async () => {
    // Arrange
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T10:00:00Z') })
    await openAsAndrew()
    const mu = within(card('Mu Trading'))
    await userEvent.click(mu.getByRole('button', { name: 'Resend ID check link to Amara Kowalski' }))
    await screen.findByText(/^ID check link sent to amara/)

    // Act
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Assert
    await waitFor(() => expect(mu.queryByRole('button', { name: /^Resend/ })).toBeNull(), { timeout: 8_000 })
  }, 12_000)

  it('if “Resend” fails, it says so', async () => {
    // Arrange
    await openAsAndrew()
    server.use(
      http.post(api(endpoints.sendIdCheck.path), () =>
        HttpResponse.json({ title: 'Down', status: 503 }, { status: 503 }),
      ),
    )

    // Act
    await userEvent.click(
      within(card('Mu Trading')).getByRole('button', { name: 'Resend ID check link to Amara Kowalski' }),
    )

    // Assert
    expect(await screen.findByText('We couldn’t send the link. Try again.')).toBeDefined()
  })

  it('“New entity” starts a draft and opens its overview', async () => {
    // Arrange
    await openAsAndrew()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'New entity' }))

    // Assert
    expect(await screen.findByText(/^Page at \/onboarding\/ent_[a-z0-9]{8}$/)).toBeDefined()
  })

  it('with nothing open, it says so and offers a new entity', async () => {
    // Arrange: only decided applications.
    await signInAs(DEMO_EMAIL.andrew)
    const decided = (await apiClient.get(endpoints.applications)).filter(
      (a) => a.status === 'Approved' || a.status === 'Rejected',
    )
    server.use(http.get(api(endpoints.applications.path), () => HttpResponse.json(decided)))

    // Act
    renderApp(<ApplicationsPage />)
    await loaded()

    // Assert
    const inProgress = screen.getByRole('region', { name: 'In progress' })
    expect(within(inProgress).getByText('No applications in progress')).toBeDefined()
    expect(within(inProgress).getByRole('button', { name: 'New entity' })).toBeDefined()
  })

  it('a new user sees their one draft and no closed applications', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    renderApp(<ApplicationsPage />)

    // Assert
    expect(await screen.findByRole('article', { name: 'Northlight Studio' })).toBeDefined()
    expect(screen.getByText('No closed applications yet')).toBeDefined()
    expect(screen.getByText('ID checks')).toBeDefined()
  })
})
