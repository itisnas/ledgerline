import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME, MU, THETA } from '@/server/seeds/entity-ids'
import { breadcrumb, mainNav } from '@/test/landmarks'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'

const server = startMockServer()

describe('as a client', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it('the sidebar moves between pages and marks where you are', async () => {
    // Arrange
    startApp(`/entities/${ACME}`)
    // The starting shell's sidebar is replaced once the page loads, so a link taken from it would be gone.
    await screen.findByRole('link', { name: 'Vendors' })
    const nav = await mainNav()

    // Act
    await userEvent.click(nav.getByRole('link', { name: 'Payments' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Payments' })).toBeTruthy()
    expect(nav.getByRole('link', { name: 'Payments' }).getAttribute('aria-current')).toBe('page')
    expect(nav.getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current')).toBeNull()
    expect(await breadcrumb()).toMatch(/Acme Corp.*Payments/)
    expect(nav.getByRole('link', { name: /Approvals/ }).textContent).toContain('4')
  })

  it.each([
    [`/entities/${ACME}`, 'Acme Corp', 'Acme Corp · Ledgerline'],
    [`/entities/${ACME}/payments`, 'Payments', 'Payments · Acme Corp · Ledgerline'],
    [`/entities/${ACME}/accounts/${VENDORS}`, 'Vendors', 'Vendors · Acme Corp · Ledgerline'],
  ])('the tab at %s says which page it is and where it sits', async (path, heading, title) => {
    // Act
    startApp(path)

    // Assert
    await screen.findByRole('heading', { level: 1, name: heading })
    await waitFor(() => expect(document.title).toBe(title))
  })

  it('an entity opened from the dashboard draws its loading view while its summary is on the way', async () => {
    // Arrange: the entity list cached by the dashboard, the summary never answered
    server.use(http.get(api(endpoints.entitySummary.path), () => new Promise<never>(() => {})))
    startApp('/')

    // Act
    await userEvent.click(await screen.findByRole('link', { name: 'Acme Corp' }))

    // Assert
    const main = within(await screen.findByRole('main', { name: 'Loading Ledgerline' }))
    expect(main.getByRole('heading', { level: 1, name: 'Acme Corp' })).toBeTruthy()
    expect(main.getByRole('button', { name: 'New payment' })).toBeTruthy()
  })

  it('an account opens from its card, under Accounts', async () => {
    // Arrange
    startApp(`/entities/${ACME}/accounts`)

    // Act
    await userEvent.click(await screen.findByRole('link', { name: 'Vendors' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Vendors' })).toBeTruthy()
    expect(await breadcrumb()).toMatch(/^Acme Corp.*Accounts.*Vendors$/)
  })

  it('an application’s overview sits under Applications', async () => {
    // Act
    startApp(`/onboarding/${MU}`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Mu Trading' })).toBeTruthy()
    expect(await breadcrumb()).toMatch(/^Applications.*Mu Trading$/)
    const nav = await mainNav()
    expect(nav.getByRole('link', { name: 'Applications' }).getAttribute('aria-current')).toBe('page')
  })

  it('an approved application’s overview is its live screen, at the entity’s level', async () => {
    // Act
    startApp(`/onboarding/${THETA}`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Theta Group is live' })).toBeTruthy()
    expect(await breadcrumb()).toMatch(/^Theta Group.*Welcome$/)
  })

  it('an application still in onboarding has no live screen: its address opens the overview', async () => {
    // Act
    startApp(`/onboarding/${MU}/live`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Mu Trading' })).toBeTruthy()
  })

  it('a section sits under its application', async () => {
    // Act
    startApp(`/onboarding/${MU}/entity-type`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Entity type' })).toBeTruthy()
    await waitFor(async () => expect(await breadcrumb()).toMatch(/^Applications.*Mu Trading.*Entity type$/))
    const nav = await mainNav()
    expect(nav.getByRole('link', { name: 'Applications' }).getAttribute('aria-current')).toBe('page')
  })
})
