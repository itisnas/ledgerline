import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { reset } from '@/server/store/db'
import { Toaster } from '@/web/components/toaster'
import { signInAs } from '@/test/session'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { setThemePreference } from '@/web/lib/preferences'
import { TopBar } from './top-bar'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())
afterEach(() => {
  server.resetHandlers()
  // The theme test picks Dark: back to the light page and no saved choice, as every test starts.
  setThemePreference('light')
  localStorage.clear()
})

const SIDEBAR = { expanded: true, toggle: () => {} }

async function showTopBarSignedIn() {
  await signInAs(DEMO_EMAIL.andrew)
  renderApp(<TopBar crumbs={[]} sidebar={SIDEBAR} />)
}

const openAccountMenu = async () => userEvent.click(await screen.findByRole('button', { name: 'Account menu' }))

describe('Account menu', () => {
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
    await userEvent.click(await screen.findByRole('button', { name: 'Account menu' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

    // Assert
    expect(await screen.findByText('We couldn’t sign you out. Try again.')).toBeDefined()
    expect(screen.queryByText('Sign-in page')).toBeNull()
  })
})
