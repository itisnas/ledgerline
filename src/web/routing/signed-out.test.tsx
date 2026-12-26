import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ACME } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { startApp } from '@/test/start-app'

startMockServer()

// A reset database has nobody signed in.
describe('signed out', () => {
  it('a visitor is sent to sign in', async () => {
    // Act
    startApp(`/entities/${ACME}/payments`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeTruthy()
  })

  it('the code page without a sign-in first goes back to sign in', async () => {
    // Act
    startApp('/mfa')

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeTruthy()
  })

  it.each([
    ['/sign-in', 'Sign in'],
    ['/sign-up', 'Create your account'],
    ['/forgot-password', 'Reset your password'],
  ])('%s opens on its own, without the shell', async (path, title) => {
    // Arrange: nothing, the address alone

    // Act
    startApp(path)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy()
    expect(screen.getByRole('contentinfo').textContent).toBe('Portfolio recreation. All data is fictional.')
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
    await waitFor(() => expect(document.title).toBe(`${title} · Ledgerline`))
  })

  it('moving between signed-out pages moves focus to the new page’s content', async () => {
    // Arrange
    startApp('/sign-in')

    // Act
    await userEvent.click(await screen.findByRole('link', { name: 'Create an account' }))

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Create your account' })
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  it('the design system’s tab says so', async () => {
    // Act
    startApp('/design-system')

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Design system' })
    await waitFor(() => expect(document.title).toBe('Design system · Ledgerline'))
  })

  it('the email code page with no sign-up waiting goes back to sign up', async () => {
    // Act
    startApp('/verify-email')

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Create your account' })).toBeTruthy()
  })
})
