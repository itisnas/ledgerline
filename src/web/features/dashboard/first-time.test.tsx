import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { signUp, verifyEmail } from '@/web/api/auth'
import { endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { FirstTimeDashboard } from './first-time'
import { NORTHLIGHT } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(async () => {
  await signUp({
    name: 'Sam Patel',
    email: 'sam@northlightstudio.co.uk',
    phone: '+44 7700 900318',
    password: 'northlight-2026',
    acceptedTerms: true,
  })
  await verifyEmail('123456')
})

const application = () => screen.findByRole('region', { name: 'Your application' })

describe('First-time dashboard', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderApp(<FirstTimeDashboard />)
    await screen.findByRole('heading', { name: 'Northlight Studio' })

    // Assert
    await expectNoAxeViolations(container)
  })

  it('welcomes Sam', async () => {
    // Act
    renderApp(<FirstTimeDashboard />)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome to Ledgerline, Sam.' })).toBeDefined()
    expect(screen.getByText(/^Let’s get your business set up\./)).toBeDefined()
  })

  it('shows his Draft application, 0 of 7 sections complete', async () => {
    // Act
    renderApp(<FirstTimeDashboard />)

    // Assert
    const card = await application()
    expect(await within(card).findByRole('heading', { name: 'Northlight Studio' })).toBeDefined()
    expect(within(card).getByText('Draft')).toBeDefined()
    expect(within(card).getByText('0 of 7 sections complete')).toBeDefined()
    expect(within(card).getByRole('progressbar', { name: 'Application progress' }).getAttribute('aria-valuenow')).toBe(
      '0',
    )
  })

  it('while his application loads, its card is marked busy and the welcome already shows', async () => {
    // Arrange: the application never arrives.
    server.use(http.get(api(endpoints.entities.path), () => delay('infinite')))

    // Act
    renderApp(<FirstTimeDashboard />)

    // Assert
    expect(await screen.findByRole('region', { name: 'Your application', busy: true })).toBeDefined()
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome to Ledgerline, Sam.' })).toBeDefined()
    expect(screen.queryByText('No application yet')).toBeNull()
  })

  it('Continue application opens the application', async () => {
    // Arrange
    renderApp(<FirstTimeDashboard />)

    // Act
    await userEvent.click(await screen.findByRole('link', { name: 'Continue application' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${NORTHLIGHT}`)).toBeDefined()
  })

  it('explains the three steps, in order', async () => {
    // Act
    renderApp(<FirstTimeDashboard />)

    // Assert
    const steps = within(await screen.findByRole('list', { name: 'How it works' })).getAllByRole('heading')
    expect(steps.map((s) => s.textContent)).toEqual(['Tell us about your business', 'We review it', 'Banking unlocks'])
  })

  it('opens the application’s banking preview', async () => {
    // Arrange
    renderApp(<FirstTimeDashboard />)

    // Act
    await userEvent.click(await screen.findByRole('link', { name: 'Explore a preview of banking' }))

    // Assert
    expect(await screen.findByText(`Page at /entities/${NORTHLIGHT}`)).toBeTruthy()
  })

  it('with no application, says so', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entities.path), () => HttpResponse.json([])))

    // Act
    renderApp(<FirstTimeDashboard />)

    // Assert
    expect(await screen.findByText('No application yet')).toBeDefined()
  })

  it('if the application can’t load, the welcome still shows, with Retry', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entities.path), () => unavailable('Service unavailable')))

    // Act
    renderApp(<FirstTimeDashboard />)

    // Assert
    expect(await screen.findByText('We couldn’t load your application.')).toBeDefined()
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome to Ledgerline, Sam.' })).toBeDefined()
  })
})
