import { screen, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { SignUpPage } from './sign-up'

const server = startMockServer()

async function setup() {
  const { user, container } = renderApp(<SignUpPage />)
  await screen.findByRole('heading', { name: 'Create your account' })

  const field = (label: string) => screen.getByLabelText(label)
  const terms = () => screen.getByRole('checkbox', { name: /I agree to the Terms of service/ })
  const acceptTerms = () => user.click(terms())
  const createAccount = () => user.click(screen.getByRole('button', { name: 'Create account' }))

  return { user, container, field, terms, acceptTerms, createAccount }
}

describe('Sign up', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = await setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('is filled in as Sam Patel, with the terms left for him to accept', async () => {
    // Act
    const { field, terms } = await setup()

    // Assert
    expect(field('Full name')).toHaveProperty('value', 'Sam Patel')
    expect(field('Work email')).toHaveProperty('value', 'sam@northlightstudio.co.uk')
    expect(within(screen.getByRole('combobox', { name: 'Country code' })).getByText('+44')).toBeDefined()
    expect(field('Mobile number')).toHaveProperty('value', '7700 900318')
    expect(terms().getAttribute('aria-checked')).toBe('false')
  })

  it('lets Sam pick another country code from the list', async () => {
    // Arrange
    const { user } = await setup()
    const countryCode = screen.getByRole('combobox', { name: 'Country code' })

    // Act
    await user.click(countryCode)
    await user.click(await screen.findByRole('option', { name: '+353 IE' }))

    // Assert
    expect(within(countryCode).getByText('+353')).toBeDefined()
  })

  it('rates the password as it is typed, in words', async () => {
    // Arrange
    const { user, field } = await setup()
    expect(screen.getByText('Strong password')).toBeDefined()

    // Act
    await user.clear(field('Password'))
    await user.type(field('Password'), 'abc')

    // Assert
    expect(screen.getByText('Weak password')).toBeDefined()
  })

  it('Create account sends a code to Sam’s email and asks for it', async () => {
    // Arrange
    const { acceptTerms, createAccount } = await setup()
    await acceptTerms()

    // Act
    await createAccount()

    // Assert
    expect(await screen.findByText('Page at /verify-email')).toBeDefined()
  })

  it('without the terms accepted, nothing is sent', async () => {
    // Arrange
    const { createAccount } = await setup()

    // Act
    await createAccount()

    // Assert: still on the form, saying what's needed, with nothing sending.
    expect(await screen.findByText('Accept the terms to continue')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Create account' })).toHaveProperty('disabled', false)
    expect(screen.queryByText('Page at /verify-email')).toBeNull()
  })

  it('each field left wrong says what it needs', async () => {
    // Arrange
    const { user, field, createAccount } = await setup()
    await user.clear(field('Full name'))
    await user.clear(field('Work email'))
    await user.type(field('Work email'), 'sam')
    await user.clear(field('Mobile number'))
    await user.clear(field('Password'))
    await user.type(field('Password'), 'short')

    // Act
    await createAccount()

    // Assert
    expect(await screen.findByText('Enter your full name')).toBeDefined()
    expect(screen.getByText('Enter an email address')).toBeDefined()
    expect(screen.getByText('Enter your mobile number')).toBeDefined()
    expect(screen.getByText('Use at least 8 characters')).toBeDefined()
    expect(screen.queryByText('Page at /verify-email')).toBeNull()
  })

  it('an email that already has an account says so, and keeps what was typed', async () => {
    // Arrange
    const { user, field, acceptTerms, createAccount } = await setup()
    await user.clear(field('Work email'))
    await user.type(field('Work email'), 'andrew@acmecorp.co.uk')
    await acceptTerms()

    // Act
    await createAccount()

    // Assert
    expect(await screen.findByText('An account with this email already exists. Sign in instead.')).toBeDefined()
    expect(field('Work email')).toHaveProperty('value', 'andrew@acmecorp.co.uk')
  })

  it('an outage asks to try again', async () => {
    // Arrange
    server.use(http.post(api(endpoints.signUp.path), () => unavailable('Service unavailable')))
    const { acceptTerms, createAccount } = await setup()
    await acceptTerms()

    // Act
    await createAccount()

    // Assert
    expect(await screen.findByText('We couldn’t create your account. Try again.')).toBeDefined()
  })

  it('people who already have an account can go to sign in', async () => {
    // Arrange
    const { user } = await setup()

    // Act
    await user.click(screen.getByRole('link', { name: 'Sign in' }))

    // Assert
    expect(await screen.findByText('Sign-in page')).toBeDefined()
  })
})
