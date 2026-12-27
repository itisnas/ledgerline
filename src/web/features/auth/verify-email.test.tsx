import { screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { signUp } from '@/web/api/auth'
import { endpoints } from '@/contract'
import { reset } from '@/server/store/db'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { VerifyEmailPage } from './verify-email'

const server = startMockServer()

beforeEach(async () => {
  await signUp({
    name: 'Sam Patel',
    email: 'sam@northlightstudio.co.uk',
    phone: '+44 7700 900318',
    password: 'northlight-2026',
    acceptedTerms: true,
  })
})

async function setup() {
  const { user, container } = renderApp(<VerifyEmailPage />)
  await screen.findByText('sam@northlightstudio.co.uk')

  const codeField = () => screen.getByRole('textbox', { name: 'Email code' })
  const typeCode = (code: string) => user.type(codeField(), code)
  const resend = () => user.click(screen.getByRole('button', { name: 'Resend code' }))

  return { user, container, codeField, typeCode, resend }
}

describe('Verify email', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = await setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('Verify email waits for all six digits', async () => {
    // Arrange
    const { typeCode } = await setup()

    // Act
    await typeCode('123')

    // Assert
    expect(screen.getByRole('button', { name: 'Verify email' })).toHaveProperty('disabled', true)
  })

  it('six digits sign Sam in to his first-time dashboard', async () => {
    // Arrange
    const { typeCode } = await setup()

    // Act
    await typeCode('123456')

    // Assert
    expect(await screen.findByText('Global dashboard')).toBeDefined()
  })

  it('Resend code says a new code is on its way', async () => {
    // Arrange
    const { resend } = await setup()

    // Act
    await resend()

    // Assert
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe('We sent a new code. The old one no longer works.'),
    )
  })

  it('a failed resend says so', async () => {
    // Arrange
    server.use(http.post(api(endpoints.resendEmailCode.path), () => unavailable('Service unavailable')))
    const { resend } = await setup()

    // Act
    await resend()

    // Assert
    expect(await screen.findByText('We couldn’t send a new code. Try again.')).toBeDefined()
  })

  it('an outage while checking the code asks to try again', async () => {
    // Arrange
    server.use(http.post(api(endpoints.verifyEmail.path), () => unavailable('Service unavailable')))
    const { typeCode } = await setup()

    // Act
    await typeCode('123456')

    // Assert
    expect(await screen.findByText('We couldn’t check the code. Try again.')).toBeDefined()
  })

  it('if the sign-up has gone (Reset demo data), it goes back to sign up', async () => {
    // Arrange
    const { user, codeField } = await setup()
    reset()

    // Act
    await user.click(codeField())
    await user.paste('123456')

    // Assert
    expect(await screen.findByText('Page at /sign-up')).toBeDefined()
  })
})
