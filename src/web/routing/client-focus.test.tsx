import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { api } from '@/server/http'
import { ACME } from '@/server/seeds/entity-ids'
import { mainNav } from '@/test/landmarks'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'

const server = startMockServer()

describe('as a client', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it('opening another page announces it, as a screen reader would otherwise hear nothing', async () => {
    // Arrange
    startApp(`/entities/${ACME}`)
    // The starting shell's sidebar is replaced once the page loads, so a link taken from it would be gone.
    await screen.findByRole('link', { name: 'Vendors' })
    const nav = await mainNav()

    // Act
    await userEvent.click(nav.getByRole('link', { name: 'Payments' }))

    // Assert: read out, and focus stays on the link, so the next Tab carries on from it.
    await waitFor(() =>
      expect(screen.getAllByRole('status').map((status) => status.textContent)).toContain(
        'Payments · Acme Corp · Ledgerline',
      ),
    )
    expect(document.activeElement).toBe(nav.getByRole('link', { name: 'Payments' }))
  })

  it('following a link that goes with its page moves focus to the new page’s content', async () => {
    // Arrange
    startApp(`/entities/${ACME}/accounts`)

    // Act
    await userEvent.click(await screen.findByRole('link', { name: 'Vendors' }))

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Vendors' })
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  it('choosing a page from a menu that goes with its page moves focus to the new page’s content', async () => {
    // Arrange
    startApp(`/entities/${ACME}`)
    // The page's loading view has the button too, and its menu closes when the page arrives.
    await screen.findByRole('link', { name: 'Vendors' })
    await userEvent.click(screen.getByRole('button', { name: 'New payment' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: /Single payment/ }))

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'New payment' })
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  it('Back before a slow page has loaded moves focus to the content of the page it returns to', async () => {
    // Arrange: the application never loads, and its loading view has replaced the link
    server.use(http.get(api('/applications/:id'), () => new Promise<never>(() => {})))
    const { goBack } = startApp('/')
    await userEvent.click(await screen.findByRole('link', { name: 'Mu Trading' }))
    await screen.findByRole('heading', { level: 1, name: 'Application' })

    // Act
    act(goBack)

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Hello, Andrew.' })
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  it('opening the app takes no focus, so its first Tab stop is the skip link', async () => {
    // Arrange
    startApp(`/entities/${ACME}/accounts`)
    await screen.findByRole('link', { name: 'Vendors' })

    // Act
    await userEvent.tab()

    // Assert
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Skip to content' }))
  })
})
