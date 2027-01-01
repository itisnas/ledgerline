import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { failAndrewsIdCheck, passportCheck } from '@/test/fail-id-check'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { ApplicationsPage } from './applications-page'
import { LAMBDA, MU, NORTHLIGHT, THETA } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

async function setup() {
  const { user } = renderApp(<ApplicationsPage />)
  await screen.findByRole('heading', { level: 1, name: 'Applications' })
  await screen.findByRole('list', { name: 'Summary' })

  const card = (name: string) => within(screen.getByRole('article', { name }))
  const closed = (name: string) =>
    tableRows(screen.getByRole('table', { name: 'Closed' })).find((row) => row.Entity === name)
  const resend = () =>
    user.click(card('Mu Trading').getByRole('button', { name: 'Resend ID check link to Amara Kowalski' }))

  return { user, card, closed, resend }
}

describe('Applications', () => {
  it('sums up who each application is waiting on', async () => {
    // Act
    await setup()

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
    const reversed = (await apiClient.get(endpoints.applications)).reverse()
    server.use(http.get(api(endpoints.applications.path), () => HttpResponse.json(reversed)))

    // Act
    await setup()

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
    const { card } = await setup()

    // Assert
    const lambda = card('Lambda Pay')
    expect(lambda.getByText('What’s left · 2 requests')).toBeDefined()
    expect(lambda.getByText('“Please confirm Daniel Osei’s date of birth.”')).toBeDefined()
    expect(lambda.getByText('The review is paused until you send both items and resubmit.')).toBeDefined()
  })

  it('each request links to its section', async () => {
    // Arrange
    const { user, card } = await setup()

    // Act
    await user.click(card('Lambda Pay').getByRole('link', { name: 'Go to Documents' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${LAMBDA}/documents`)).toBeDefined()
  })

  it('Mu Trading shows the sections left and who hasn’t done their ID check', async () => {
    // Act
    const { card } = await setup()

    // Assert
    const mu = card('Mu Trading')
    expect(mu.getByText('What’s left · 5 of 7 sections')).toBeDefined()
    expect(mu.getByText('You and Amara Kowalski')).toBeDefined()
    expect(mu.getByText('5 sections to finish, and Amara hasn’t opened the ID check link yet.')).toBeDefined()
    expect(mu.getByText('ID checks · 1 of 4 verified')).toBeDefined()
    expect(mu.getByText('Link sent 12/12/26 · not opened')).toBeDefined()
  })

  it('when your own check fails, Mu Trading says to try again in Verify your identity, not to send a link', async () => {
    // Arrange
    await failAndrewsIdCheck()

    // Act
    const { card } = await setup()

    // Assert
    expect(card('Mu Trading').getByText('Your check failed. Try again in Verify your identity.')).toBeDefined()
  })

  it('“Continue” on a draft opens its first unfinished section', async () => {
    // Arrange
    const { user, card } = await setup()

    // Act
    await user.click(card('Mu Trading').getByRole('link', { name: 'Continue' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}/company-details`)).toBeDefined()
  })

  it('Kappa Logistics is with compliance, and says the review is running late', async () => {
    // Act
    const { card } = await setup()

    // Assert
    const kappa = card('Kappa Logistics')
    expect(kappa.getByText('Nothing for you to do')).toBeDefined()
    expect(
      kappa.getByText('Nadia Karim is reviewing it. This is taking longer than the usual 2 working days.'),
    ).toBeDefined()
    expect(kappa.getByText('ID checks · all verified')).toBeDefined()
  })

  it('lists closed applications with their decision and outcome', async () => {
    // Act
    const { closed } = await setup()

    // Assert
    expect(closed('Theta Group')).toMatchObject({ Decision: 'Approved', Outcome: 'Live since 02/11/26' })
    expect(closed('Nu Ventures')).toMatchObject({
      Decision: 'Rejected',
      Outcome: 'We couldn’t verify the source of funds. This decision is final.',
    })
  })

  it('an approved one opens its entity’s dashboard', async () => {
    // Arrange
    const { user } = await setup()

    // Act
    await user.click(
      within(screen.getByRole('row', { name: /^Theta Group/ })).getByRole('link', { name: 'Open dashboard' }),
    )

    // Assert
    expect(await screen.findByText(`Page at /entities/${THETA}`)).toBeDefined()
  })

  it('“Resend” sends the ID check link again and says where it went', async () => {
    // Arrange
    const { resend } = await setup()

    // Act
    await resend()

    // Assert
    expect(await screen.findByText(/^ID check link sent to amara/)).toBeDefined()
  })

  it('shows the check finishing after “Resend”, without a refresh', async () => {
    // Arrange
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T10:00:00Z') })
    const { card, resend } = await setup()
    const mu = card('Mu Trading')
    await resend()
    await screen.findByText(/^ID check link sent to amara/)

    // Act
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Assert
    await waitFor(() => expect(mu.queryByRole('button', { name: /^Resend/ })).toBeNull(), { timeout: 8_000 })
  })

  it('shows your own identity check finishing, without a refresh', async () => {
    // Arrange: Sam's application has nobody else on it, so only the identity check keeps the page asking.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T10:00:00Z') })
    await signInAs(DEMO_EMAIL.sam)
    await passportCheck(NORTHLIGHT)
    const { card } = await setup()
    const northlight = card('Northlight Studio')
    expect(northlight.getByText('Verify your identity')).toBeDefined()

    // Act
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Assert
    await waitFor(() => expect(northlight.queryByText('Verify your identity')).toBeNull(), { timeout: 8_000 })
  })

  it('if “Resend” fails, it says so', async () => {
    // Arrange
    const { resend } = await setup()
    server.use(http.post(api(endpoints.sendIdCheck.path), () => unavailable('Down')))

    // Act
    await resend()

    // Assert
    expect(await screen.findByText('We couldn’t send the link. Try again.')).toBeDefined()
  })

  it('“New entity” starts a draft and opens its overview', async () => {
    // Arrange
    const { user } = await setup()

    // Act
    await user.click(screen.getByRole('button', { name: 'New entity' }))

    // Assert
    expect(await screen.findByText(/^Page at \/onboarding\/ent_[a-z0-9]{8}$/)).toBeDefined()
  })

  it('with nothing open, it says so and offers a new entity', async () => {
    // Arrange: only decided applications.
    const decided = (await apiClient.get(endpoints.applications)).filter(
      (a) => a.status === 'Approved' || a.status === 'Rejected',
    )
    server.use(http.get(api(endpoints.applications.path), () => HttpResponse.json(decided)))

    // Act
    await setup()

    // Assert
    const inProgress = screen.getByRole('region', { name: 'In progress' })
    expect(within(inProgress).getByText('No applications in progress')).toBeDefined()
    expect(within(inProgress).getByRole('button', { name: 'New entity' })).toBeDefined()
    expect(screen.getByRole('table', { name: 'Closed' })).toBeDefined()
  })

  it('a new user sees their one draft and no closed applications', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    await setup()

    // Assert
    expect(screen.getByRole('article', { name: 'Northlight Studio' })).toBeDefined()
    expect(screen.getByText('No closed applications yet')).toBeDefined()
    expect(screen.getByText('ID checks')).toBeDefined()
  })
})
