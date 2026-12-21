import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { apiClient } from '@/api/client'
import { DEMO_PASSWORD, endpoints } from '@/api/contract'
import { reset } from '@/mocks/db'
import { handlers } from '@/mocks/handlers'
import { api } from '@/mocks/http'
import { unavailable } from '@/mocks/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { MfaPage } from './mfa'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(async () => {
  reset()
  await signIn('andrew@acmecorp.co.uk')
})
afterEach(() => server.resetHandlers())

const signIn = (email: string) => apiClient.send(endpoints.signIn, { email, password: DEMO_PASSWORD })
const digit = (n: number) => screen.getByLabelText(`Digit ${n} of 6`)

describe('Two-step verification', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderApp(<MfaPage />)
    await screen.findByText('We sent a code to •••• ••• 4821')

    // Assert
    await expectNoAxeViolations(container)
  })

  it('typing six digits moves along the boxes and signs Andrew in to the global dashboard', async () => {
    // Arrange
    renderApp(<MfaPage />)
    await userEvent.click(await screen.findByLabelText('Digit 1 of 6'))

    // Act
    await userEvent.keyboard('123456')

    // Assert
    expect(await screen.findByText('Global dashboard')).toBeDefined()
    expect((await apiClient.get(endpoints.me)).name).toBe('Andrew Mensah')
  })

  it('each digit moves focus to the next box', async () => {
    // Arrange
    renderApp(<MfaPage />)
    await userEvent.click(await screen.findByLabelText('Digit 1 of 6'))

    // Act
    await userEvent.keyboard('12')

    // Assert
    expect(digit(1)).toHaveProperty('value', '1')
    expect(digit(2)).toHaveProperty('value', '2')
    expect(document.activeElement).toBe(digit(3))
  })

  it('letters are ignored', async () => {
    // Arrange
    renderApp(<MfaPage />)
    await userEvent.click(await screen.findByLabelText('Digit 1 of 6'))

    // Act
    await userEvent.keyboard('a')

    // Assert
    expect(digit(1)).toHaveProperty('value', '')
    expect(document.activeElement).toBe(digit(1))
  })

  it('Backspace in an empty box clears the one before and moves back to it', async () => {
    // Arrange
    renderApp(<MfaPage />)
    await userEvent.click(await screen.findByLabelText('Digit 1 of 6'))
    await userEvent.keyboard('12')

    // Act
    await userEvent.keyboard('{Backspace}')

    // Assert
    expect(digit(2)).toHaveProperty('value', '')
    expect(document.activeElement).toBe(digit(2))
  })

  it('pasting the whole code fills every box and signs in', async () => {
    // Arrange
    renderApp(<MfaPage />)
    await userEvent.click(await screen.findByLabelText('Digit 1 of 6'))

    // Act
    await userEvent.paste('654 321')

    // Assert
    expect(await screen.findByText('Global dashboard')).toBeDefined()
  })

  it('Nadia lands in the Compliance console', async () => {
    // Arrange
    await signIn('nadia@ledgerline.io')
    renderApp(<MfaPage />)
    await userEvent.click(await screen.findByLabelText('Digit 1 of 6'))

    // Act
    await userEvent.paste('123456')

    // Assert
    expect(await screen.findByText('Compliance console')).toBeDefined()
  })

  it('Backspace in a filled box clears that digit and stays there', async () => {
    // Arrange
    renderApp(<MfaPage />)
    await userEvent.click(await screen.findByLabelText('Digit 1 of 6'))
    await userEvent.keyboard('12')
    await userEvent.click(digit(2))

    // Act
    await userEvent.keyboard('{Backspace}')

    // Assert
    expect(digit(1)).toHaveProperty('value', '1')
    expect(digit(2)).toHaveProperty('value', '')
    expect(document.activeElement).toBe(digit(2))
  })

  it('while the code is checked, the boxes and Verify are disabled', async () => {
    // Arrange: the check never answers.
    server.use(http.post(api('/auth/mfa'), () => delay('infinite')))
    renderApp(<MfaPage />)
    await userEvent.click(await screen.findByLabelText('Digit 1 of 6'))

    // Act
    await userEvent.keyboard('123456')

    // Assert
    expect(await screen.findByRole('button', { name: 'Verifying…' })).toHaveProperty('disabled', true)
    expect(digit(6)).toHaveProperty('disabled', true)
  })

  it('if the check fails, the code stays and Verify tries it again', async () => {
    // Arrange
    server.use(http.post(api('/auth/mfa'), () => unavailable('Service unavailable'), { once: true }))
    renderApp(<MfaPage />)
    await userEvent.click(await screen.findByLabelText('Digit 1 of 6'))
    await userEvent.keyboard('123456')
    expect((await screen.findByRole('alert')).textContent).toBe('We couldn’t check the code. Try again.')

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Verify' }))

    // Assert
    expect(await screen.findByText('Global dashboard')).toBeDefined()
  })

  it('if the sign-in has gone (Reset demo data), it goes back to sign in', async () => {
    // Arrange
    renderApp(<MfaPage />)
    await screen.findByLabelText('Digit 1 of 6')
    reset()
    await userEvent.click(digit(1))

    // Act
    await userEvent.paste('123456')

    // Assert
    expect(await screen.findByText('Sign-in page')).toBeDefined()
  })
})
