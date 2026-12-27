import { screen } from '@testing-library/react'
import { delay, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { ForgotPasswordPage } from './forgot-password'

const server = startMockServer()

/** The page, with the email typed on sign-in. */
async function setup(email = 'andrew@acmecorp.co.uk') {
  const { user, container } = renderApp(<ForgotPasswordPage email={email} />)

  const form = () => screen.findByRole('heading', { name: 'Reset your password' })
  const emailField = () => screen.getByLabelText('Work email')
  const sendLink = () => user.click(screen.getByRole('button', { name: 'Send reset link' }))
  const linkSent = () => screen.findByRole('heading', { name: 'Check your email' })

  await form()

  return { user, container, form, emailField, sendLink, linkSent }
}

describe('Forgot password', () => {
  it('has no accessibility violations on the form', async () => {
    // Act
    const { container } = await setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('has no accessibility violations once the link is sent', async () => {
    // Arrange
    const { container, sendLink, linkSent } = await setup()

    // Act
    await sendLink()
    await linkSent()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('starts with the email typed on sign-in', async () => {
    // Act
    const { emailField } = await setup()

    // Assert
    expect(emailField()).toHaveProperty('value', 'andrew@acmecorp.co.uk')
  })

  it('confirms without saying whether the email has an account', async () => {
    // Arrange
    const { user, emailField, sendLink, linkSent } = await setup('')
    await user.type(emailField(), 'nobody@example.com')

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
    const { user, form, emailField, sendLink, linkSent } = await setup()
    await sendLink()
    await linkSent()

    // Act
    await user.click(screen.getByRole('button', { name: 'Try another' }))

    // Assert
    await form()
    expect(emailField()).toHaveProperty('value', 'andrew@acmecorp.co.uk')
    expect(emailField()).toBe(document.activeElement)
  })

  it('goes back to sign in once the link is sent', async () => {
    // Arrange
    const { user, sendLink, linkSent } = await setup()
    await sendLink()
    await linkSent()

    // Act
    await user.click(screen.getByRole('link', { name: 'Back to sign in' }))

    // Assert
    expect(await screen.findByText('Sign-in page')).toBeDefined()
  })

  it('while sending, the button says so and can’t be pressed twice', async () => {
    // Arrange: the request never answers.
    server.use(http.post(api(endpoints.sendResetLink.path), () => delay('infinite')))
    const { sendLink } = await setup()

    // Act
    await sendLink()

    // Assert
    const button = await screen.findByRole('button', { name: 'Sending…' })
    expect(button).toHaveProperty('disabled', true)
  })

  it('an outage asks to try again', async () => {
    // Arrange
    server.use(http.post(api(endpoints.sendResetLink.path), () => unavailable('Service unavailable')))
    const { sendLink } = await setup()

    // Act
    await sendLink()

    // Assert
    expect(await screen.findByText('We couldn’t send the link. Try again.')).toBeDefined()
  })
})
