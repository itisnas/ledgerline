import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { endpoints } from '@/contract'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { ForgotPasswordPage } from './forgot-password'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())
afterEach(() => server.resetHandlers())

const emailField = () => screen.getByLabelText('Work email')
const sendLink = () => userEvent.click(screen.getByRole('button', { name: 'Send reset link' }))
const loaded = () => screen.findByRole('heading', { name: 'Reset your password' })
const linkSent = () => screen.findByRole('heading', { name: 'Check your email' })

describe('Forgot password', () => {
  it('has no accessibility violations on the form', async () => {
    // Act
    const { container } = renderApp(<ForgotPasswordPage email="andrew@acmecorp.co.uk" />)
    await loaded()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('has no accessibility violations once the link is sent', async () => {
    // Arrange
    const { container } = renderApp(<ForgotPasswordPage email="andrew@acmecorp.co.uk" />)
    await loaded()

    // Act
    await sendLink()
    await linkSent()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('starts with the email typed on sign-in', async () => {
    // Act
    renderApp(<ForgotPasswordPage email="andrew@acmecorp.co.uk" />)
    await loaded()

    // Assert
    expect(emailField()).toHaveProperty('value', 'andrew@acmecorp.co.uk')
  })

  it('confirms without saying whether the email has an account', async () => {
    // Arrange
    renderApp(<ForgotPasswordPage email="" />)
    await loaded()
    await userEvent.type(emailField(), 'nobody@example.com')

    // Act
    await sendLink()

    // Assert
    expect(await linkSent()).toBe(document.activeElement)
    expect(screen.getByRole('status').textContent).toBe(
      'If an account exists for nobody@example.com, we’ve sent a link.',
    )
  })

  it('“Try another” goes back to the form with the email kept', async () => {
    // Arrange
    renderApp(<ForgotPasswordPage email="andrew@acmecorp.co.uk" />)
    await loaded()
    await sendLink()
    await linkSent()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Try another' }))

    // Assert
    await loaded()
    expect(emailField()).toHaveProperty('value', 'andrew@acmecorp.co.uk')
    expect(emailField()).toBe(document.activeElement)
  })

  it('goes back to sign in once the link is sent', async () => {
    // Arrange
    renderApp(<ForgotPasswordPage email="andrew@acmecorp.co.uk" />)
    await loaded()
    await sendLink()
    await linkSent()

    // Act
    await userEvent.click(screen.getByRole('link', { name: 'Back to sign in' }))

    // Assert
    expect(await screen.findByText('Sign-in page')).toBeDefined()
  })

  it('while sending, the button says so and can’t be pressed twice', async () => {
    // Arrange: the request never answers.
    server.use(http.post(api(endpoints.sendResetLink.path), () => delay('infinite')))
    renderApp(<ForgotPasswordPage email="andrew@acmecorp.co.uk" />)
    await loaded()

    // Act
    await sendLink()

    // Assert
    const button = await screen.findByRole('button', { name: 'Sending…' })
    expect(button).toHaveProperty('disabled', true)
  })

  it('an outage asks to try again', async () => {
    // Arrange
    server.use(http.post(api(endpoints.sendResetLink.path), () => unavailable('Service unavailable')))
    renderApp(<ForgotPasswordPage email="andrew@acmecorp.co.uk" />)
    await loaded()

    // Act
    await sendLink()

    // Assert
    expect(await screen.findByText('We couldn’t send the link. Try again.')).toBeDefined()
  })
})
