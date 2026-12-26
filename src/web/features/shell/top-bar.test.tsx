import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type DemoHealth } from '@/contract'
import { api } from '@/server/http'
import { setRandom } from '@/server/random'
import { saveHealth } from '@/server/store/demo'
import { Toaster } from '@/web/components/toaster'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { setThemePreference } from '@/web/lib/preferences'
import { TopBar } from './top-bar'

const server = startMockServer()

afterEach(() => {
  setRandom(Math.random)
  // The theme test picks Dark: back to the light page and no saved choice, as every test starts.
  setThemePreference('light')
  localStorage.clear()
})

const SIDEBAR = { expanded: true, toggle: () => {} }

async function showTopBarSignedIn() {
  await signInAs(DEMO_EMAIL.andrew)
  renderApp(<TopBar crumbs={[]} sidebar={SIDEBAR} />)
}

const openAccountMenu = async () =>
  userEvent.click(await screen.findByRole('button', { name: 'Andrew Mensah, account menu' }))

describe('Top bar while the session loads', () => {
  it('shows Demo and the initial once the name is known, with nothing to open yet', async () => {
    // Act
    renderApp(<TopBar crumbs={[]} sidebar={SIDEBAR} still={{ name: 'Andrew Mensah' }} />)

    // Assert
    expect(await screen.findByText('Demo')).toBeDefined()
    expect(screen.getByText('A')).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Demo' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Andrew Mensah, account menu' })).toBeNull()
  })
})

describe('Account menu', () => {
  // Label in Name (WCAG 2.5.3): the button shows only Andrew's initial, so its name starts with his name.
  it('is named by who is signed in, whose initial it shows', async () => {
    // Act
    await showTopBarSignedIn()

    // Assert
    const button = await screen.findByRole('button', { name: 'Andrew Mensah, account menu' })
    expect(button.textContent).toBe('A')
  })

  it('is a valid menu: every part is a menu item, a group or a separator', async () => {
    // Arrange
    await showTopBarSignedIn()

    // Act
    await openAccountMenu()

    // Assert
    // Named by who is signed in, since arrow keys only stop on items.
    const menu = await screen.findByRole('menu', { name: 'Account, Andrew Mensah' })
    await expectNoAxeViolations(menu)
  })

  // Menu radio items, so the menu's own arrow keys reach them; buttons inside a menu can't be reached.
  it('the theme is one of the menu’s own choices, and picking one keeps the menu open', async () => {
    // Arrange
    await showTopBarSignedIn()
    await openAccountMenu()
    const dark = await screen.findByRole('menuitemradio', { name: 'Dark' })

    // Act
    await userEvent.click(dark)

    // Assert
    expect(dark.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeDefined()
    expect(screen.getByRole('menu')).toBeDefined()
  })
})

describe('Sign out, from the account menu (signing out for real: app-start.test)', () => {
  it('if it fails, it says so and stays where it was', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    server.use(
      http.post(api(endpoints.signOut.path), () => HttpResponse.json({ title: 'Down', status: 503 }, { status: 503 })),
    )
    renderApp(
      <>
        <TopBar crumbs={[]} sidebar={SIDEBAR} />
        <Toaster />
      </>,
    )
    await openAccountMenu()

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

    // Assert
    expect(await screen.findByText('We couldn’t sign you out. Try again.')).toBeDefined()
    expect(screen.queryByText('Sign-in page')).toBeNull()
  })
})

describe('Connection banner, as the presenter breaks the backend from Demo controls', () => {
  const banner = () => screen.getByRole('status', { name: 'Connection' })

  const WARNINGS: [string, DemoHealth][] = [
    [
      'Payments are temporarily unavailable. Everything else is working.',
      { mode: 'partial', partialService: 'payments', schedule: null },
    ],
    ['Some services are running slowly.', { mode: 'degraded', partialService: 'fx', schedule: null }],
  ]

  it.each(WARNINGS)('warns “%s”', async (message, health) => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    saveHealth(health)
    // A degraded backend fails 1 request in 10 at random; pin the roll so none do and the bar has what it needs to show.
    setRandom(() => 0.5)

    // Act
    renderApp(<TopBar crumbs={[]} sidebar={SIDEBAR} />)

    // Assert
    await waitFor(() => expect(banner().textContent).toBe(message))
  })

  it('says it can’t reach Ledgerline when the health check fails, and counts down to the next try', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    server.use(http.get(api(endpoints.health.path), () => HttpResponse.error()))

    // Act
    renderApp(<TopBar crumbs={[]} sidebar={SIDEBAR} />)

    // Assert
    await waitFor(() => expect(banner().textContent).toMatch(/^We can’t reach Ledgerline right now\./))
    await waitFor(() => expect(banner().textContent).toMatch(/Retrying in \d+s…/))
  })

  it('Retry now checks the backend again at once', async () => {
    // Arrange: a backend that can't be reached, counting how often it is asked.
    let checks = 0
    server.use(
      http.get(api(endpoints.health.path), () => {
        checks += 1
        return HttpResponse.error()
      }),
    )
    await signInAs(DEMO_EMAIL.andrew)
    renderApp(<TopBar crumbs={[]} sidebar={SIDEBAR} />)
    const retry = await within(await screen.findByRole('status', { name: 'Connection' })).findByRole('button', {
      name: 'Retry now',
    })
    const before = checks

    // Act
    await userEvent.click(retry)

    // Assert
    await waitFor(() => expect(checks).toBeGreaterThan(before))
  })
})
