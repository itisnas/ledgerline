import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { endpoints } from '@/contract'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { SignUpPage } from './sign-up'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())
afterEach(() => server.resetHandlers())

const field = (label: string) => screen.getByLabelText(label)
const terms = () => screen.getByRole('checkbox', { name: /I agree to the Terms of service/ })
const createAccount = () => screen.getByRole('button', { name: 'Create account' })
const loaded = () => screen.findByRole('heading', { name: 'Create your account' })

describe('Sign up', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderApp(<SignUpPage />)
    await loaded()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('is filled in as Sam Patel, with the terms left for him to accept', async () => {
    // Act
    renderApp(<SignUpPage />)
    await loaded()

    // Assert
    expect(field('Full name')).toHaveProperty('value', 'Sam Patel')
    expect(field('Work email')).toHaveProperty('value', 'sam@northlightstudio.co.uk')
    expect(within(screen.getByRole('combobox', { name: 'Country code' })).getByText('+44')).toBeDefined()
    expect(field('Mobile number')).toHaveProperty('value', '7700 900318')
    expect(terms().getAttribute('aria-checked')).toBe('false')
  })

  it('lets Sam pick another country code from the list', async () => {
    // Arrange
    renderApp(<SignUpPage />)
    await loaded()
    const countryCode = screen.getByRole('combobox', { name: 'Country code' })

    // Act
    await userEvent.click(countryCode)
    await userEvent.click(await screen.findByRole('option', { name: '+353 IE' }))

    // Assert
    expect(within(countryCode).getByText('+353')).toBeDefined()
  })

  it('rates the password as it is typed, in words', async () => {
    // Arrange
    renderApp(<SignUpPage />)
    await loaded()
    expect(screen.getByText('Strong password')).toBeDefined()

    // Act
    await userEvent.clear(field('Password'))
    await userEvent.type(field('Password'), 'abc')

    // Assert
    expect(screen.getByText('Weak password')).toBeDefined()
  })

  it('Create account sends a code to Sam’s email and asks for it', async () => {
    // Arrange
    renderApp(<SignUpPage />)
    await loaded()
    await userEvent.click(terms())

    // Act
    await userEvent.click(createAccount())

    // Assert
    expect(await screen.findByText('Page at /verify-email')).toBeDefined()
  })

  it('without the terms accepted, nothing is sent', async () => {
    // Arrange
    renderApp(<SignUpPage />)
    await loaded()

    // Act
    await userEvent.click(createAccount())

    // Assert: still on the form, saying what's needed, with nothing sending.
    expect(await screen.findByText('Accept the terms to continue')).toBeDefined()
    expect(createAccount()).toHaveProperty('disabled', false)
    expect(screen.queryByText('Page at /verify-email')).toBeNull()
  })

  it('each field left wrong says what it needs', async () => {
    // Arrange
    renderApp(<SignUpPage />)
    await loaded()
    await userEvent.clear(field('Full name'))
    await userEvent.clear(field('Work email'))
    await userEvent.type(field('Work email'), 'sam')
    await userEvent.clear(field('Mobile number'))
    await userEvent.clear(field('Password'))
    await userEvent.type(field('Password'), 'short')

    // Act
    await userEvent.click(createAccount())

    // Assert
    expect(await screen.findByText('Enter your full name')).toBeDefined()
    expect(screen.getByText('Enter an email address')).toBeDefined()
    expect(screen.getByText('Enter your mobile number')).toBeDefined()
    expect(screen.getByText('Use at least 8 characters')).toBeDefined()
    expect(screen.queryByText('Page at /verify-email')).toBeNull()
  })

  it('an email that already has an account says so, and keeps what was typed', async () => {
    // Arrange
    renderApp(<SignUpPage />)
    await loaded()
    await userEvent.clear(field('Work email'))
    await userEvent.type(field('Work email'), 'andrew@acmecorp.co.uk')
    await userEvent.click(terms())

    // Act
    await userEvent.click(createAccount())

    // Assert
    expect(await screen.findByText('An account with this email already exists. Sign in instead.')).toBeDefined()
    expect(field('Work email')).toHaveProperty('value', 'andrew@acmecorp.co.uk')
  })

  it('an outage asks to try again', async () => {
    // Arrange
    server.use(http.post(api(endpoints.signUp.path), () => unavailable('Service unavailable')))
    renderApp(<SignUpPage />)
    await loaded()
    await userEvent.click(terms())

    // Act
    await userEvent.click(createAccount())

    // Assert
    expect(await screen.findByText('We couldn’t create your account. Try again.')).toBeDefined()
  })

  it('people who already have an account can go to sign in', async () => {
    // Arrange
    renderApp(<SignUpPage />)
    await loaded()

    // Act
    await userEvent.click(screen.getByRole('link', { name: 'Sign in' }))

    // Assert
    expect(await screen.findByText('Sign-in page')).toBeDefined()
  })
})
