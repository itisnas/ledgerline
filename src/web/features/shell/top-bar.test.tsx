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
import { renderApp } from '@/test/render-app'
import { TopBar } from './top-bar'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())
afterEach(() => server.resetHandlers())

describe('Sign out, from the account menu (signing out for real: app-start.test)', () => {
  it('if it fails, it says so and stays where it was', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    server.use(http.post(api(endpoints.signOut.path), () => HttpResponse.json({ title: 'Down', status: 503 }, { status: 503 })))
    renderApp(
      <>
        <TopBar crumbs={[]} />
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
