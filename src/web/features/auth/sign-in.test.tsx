import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { verifyCode } from '@/web/api/auth'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { SignInPage } from './sign-in'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())
afterEach(() => server.resetHandlers())

/** Who the sign-in was for: finish it with any code and see who is signed in. */
const signedInAs = async () => (await verifyCode('123456')).name
const email = () => screen.getByLabelText('Email')
const password = () => screen.getByLabelText('Password')

describe('Sign in', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderApp(<SignInPage />)
    await screen.findByRole('heading', { name: 'Sign in' })

    // Assert
    await expectNoAxeViolations(container)
  })

  // Every piece of text sits in a landmark, so a screen reader moving by landmark misses none of it.
  it('shows the brand panel as the page’s banner', async () => {
    // Act
    renderApp(<SignInPage />)

    // Assert
    expect((await screen.findByRole('banner')).textContent).toContain('Every line accounted for.')
  })

  it('is filled in with Andrew’s demo credentials', async () => {
    // Act
    renderApp(<SignInPage />)

    // Assert
    expect(await screen.findByLabelText('Email')).toHaveProperty('value', 'andrew@acmecorp.co.uk')
    expect(password()).toHaveProperty('value', 'demo1234')
  })

  it('Sign in asks for the code', async () => {
    // Arrange
    renderApp(<SignInPage />)

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }))

    // Assert
    expect(await screen.findByText('Two-step verification page')).toBeDefined()
  })

  it('an email and password left out say what each needs, and nothing is sent', async () => {
    // Arrange
    renderApp(<SignInPage />)
    await userEvent.clear(await screen.findByLabelText('Email'))
    await userEvent.type(email(), 'andrew')
    await userEvent.clear(password())

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    // Assert
    expect(await screen.findByText('Enter an email address')).toBeDefined()
    expect(screen.getByText('Enter your password')).toBeDefined()
    expect(email().getAttribute('aria-invalid')).toBe('true')
    expect(screen.queryByText('Page at /mfa')).toBeNull()
  })

  it('a fixed field stops saying what was wrong as soon as it is fixed', async () => {
    // Arrange
    renderApp(<SignInPage />)
    await userEvent.clear(await screen.findByLabelText('Password'))
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    await screen.findByText('Enter your password')

    // Act
    await userEvent.type(password(), 'x')

    // Assert
    expect(screen.queryByText('Enter your password')).toBeNull()
  })

  it('a wrong password shows why, and keeps what was typed', async () => {
    // Arrange
    renderApp(<SignInPage />)
    await userEvent.clear(await screen.findByLabelText('Password'))
    await userEvent.type(password(), 'wrong')

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    // Assert
    expect((await screen.findByRole('alert')).textContent).toBe('That email and password don’t match.')
    expect(email()).toHaveProperty('value', 'andrew@acmecorp.co.uk')
    expect(password()).toHaveProperty('value', 'wrong')
    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveProperty('disabled', false)
  })

  it('while signing in, the button says so and can’t be pressed twice', async () => {
    // Arrange: the sign-in request never answers.
    server.use(http.post(api('/auth/sign-in'), () => delay('infinite')))
    renderApp(<SignInPage />)

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }))

    // Assert
    const button = await screen.findByRole('button', { name: 'Signing in…' })
    expect(button).toHaveProperty('disabled', true)
  })

  it('if the backend is down, it says to try again and keeps the form usable', async () => {
    // Arrange
    server.use(http.post(api('/auth/sign-in'), () => unavailable('Service unavailable')))
    renderApp(<SignInPage />)

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }))

    // Assert
    expect((await screen.findByRole('alert')).textContent).toBe('We couldn’t sign you in. Try again.')
    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveProperty('disabled', false)
  })

  it('“Sign in as Nadia (compliance)” signs in as Nadia', async () => {
    // Arrange
    renderApp(<SignInPage />)

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in as Nadia (compliance)' }))

    // Assert
    expect(await screen.findByText('Two-step verification page')).toBeDefined()
    expect(await signedInAs()).toBe('Nadia Karim')
  })

  it('“Sign in as Andrew (client)” signs in as Andrew, whatever is typed', async () => {
    // Arrange
    renderApp(<SignInPage />)
    await userEvent.clear(await screen.findByLabelText('Email'))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Sign in as Andrew (client)' }))

    // Assert
    expect(await screen.findByText('Two-step verification page')).toBeDefined()
    expect(await signedInAs()).toBe('Andrew Mensah')
  })
})
