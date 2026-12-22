import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { signUp } from '@/web/api/auth'
import { endpoints } from '@/contract'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { VerifyEmailPage } from './verify-email'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(async () => {
  reset()
  await signUp({
    name: 'Sam Patel',
    email: 'sam@northlightstudio.co.uk',
    phone: '+44 7700 900318',
    password: 'northlight-2026',
    acceptedTerms: true,
  })
})

afterEach(() => server.resetHandlers())

const loaded = () => screen.findByText('sam@northlightstudio.co.uk')
const verify = () => screen.getByRole('button', { name: 'Verify email' })
const codeField = () => screen.getByRole('textbox', { name: 'Email code' })

describe('Verify email', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderApp(<VerifyEmailPage />)
    await loaded()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('Verify email waits for all six digits', async () => {
    // Arrange
    renderApp(<VerifyEmailPage />)
    await loaded()
    await userEvent.click(codeField())

    // Act
    await userEvent.keyboard('123')

    // Assert
    expect(verify()).toHaveProperty('disabled', true)
  })

  it('six digits sign Sam in to his first-time dashboard', async () => {
    // Arrange
    renderApp(<VerifyEmailPage />)
    await loaded()
    await userEvent.click(codeField())

    // Act
    await userEvent.keyboard('123456')

    // Assert
    expect(await screen.findByText('Global dashboard')).toBeDefined()
  })

  it('Resend code says a new code is on its way', async () => {
    // Arrange
    renderApp(<VerifyEmailPage />)
    await loaded()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Resend code' }))

    // Assert
    expect((await screen.findByRole('status')).textContent).toBe('We sent a new code. The old one no longer works.')
  })

  it('a failed resend says so', async () => {
    // Arrange
    server.use(http.post(api(endpoints.resendEmailCode.path), () => unavailable('Service unavailable')))
    renderApp(<VerifyEmailPage />)
    await loaded()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Resend code' }))

    // Assert
    expect(await screen.findByText('We couldn’t send a new code. Try again.')).toBeDefined()
  })

  it('an outage while checking the code asks to try again', async () => {
    // Arrange
    server.use(http.post(api(endpoints.verifyEmail.path), () => unavailable('Service unavailable')))
    renderApp(<VerifyEmailPage />)
    await loaded()
    await userEvent.click(codeField())

    // Act
    await userEvent.keyboard('123456')

    // Assert
    expect(await screen.findByText('We couldn’t check the code. Try again.')).toBeDefined()
  })

  it('if the sign-up has gone (Reset demo data), it goes back to sign up', async () => {
    // Arrange
    renderApp(<VerifyEmailPage />)
    await loaded()
    reset()
    await userEvent.click(codeField())

    // Act
    await userEvent.paste('123456')

    // Assert
    expect(await screen.findByText('Page at /sign-up')).toBeDefined()
  })
})
