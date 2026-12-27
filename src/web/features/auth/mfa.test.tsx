import { screen } from '@testing-library/react'
import { delay, http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_PASSWORD, endpoints } from '@/contract'
import { reset } from '@/server/store/db'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { MfaPage } from './mfa'

const server = startMockServer()

const signIn = (email: string) => apiClient.send(endpoints.signIn, { email, password: DEMO_PASSWORD })

beforeEach(async () => {
  await signIn('andrew@acmecorp.co.uk')
})

async function setup() {
  const { user, container } = renderApp(<MfaPage />)
  await screen.findByRole('textbox', { name: 'Verification code' })

  const codeField = () => screen.getByRole('textbox', { name: 'Verification code' })
  const typeCode = (code: string) => user.type(codeField(), code)
  const pasteCode = async (code: string) => {
    await user.click(codeField())
    await user.paste(code)
  }

  return { user, container, codeField, typeCode, pasteCode }
}

describe('Two-step verification', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = await setup()

    // Assert
    expect(screen.getByText('We sent a code to •••• ••• 4821')).toBeDefined()
    await expectNoAxeViolations(container)
  })

  it('typing six digits signs Andrew in to the global dashboard', async () => {
    // Arrange
    const { typeCode } = await setup()

    // Act
    await typeCode('123456')

    // Assert
    expect(await screen.findByText('Global dashboard')).toBeDefined()
    expect((await apiClient.get(endpoints.me)).name).toBe('Andrew Mensah')
  })

  it('each digit typed shows in the code', async () => {
    // Arrange
    const { codeField, typeCode } = await setup()

    // Act
    await typeCode('12')

    // Assert
    expect(codeField()).toHaveProperty('value', '12')
  })

  it('letters are ignored', async () => {
    // Arrange
    const { codeField, typeCode } = await setup()

    // Act
    await typeCode('a')

    // Assert
    expect(codeField()).toHaveProperty('value', '')
  })

  it('Backspace removes the last digit', async () => {
    // Arrange
    const { user, codeField, typeCode } = await setup()
    await typeCode('12')

    // Act
    await user.keyboard('{Backspace}')

    // Assert
    expect(codeField()).toHaveProperty('value', '1')
  })

  it('pasting the whole code signs in', async () => {
    // Arrange
    const { pasteCode } = await setup()

    // Act
    await pasteCode('654 321')

    // Assert
    expect(await screen.findByText('Global dashboard')).toBeDefined()
  })

  it('Nadia lands in the Compliance console', async () => {
    // Arrange
    await signIn('nadia@ledgerline.io')
    const { pasteCode } = await setup()

    // Act
    await pasteCode('123456')

    // Assert
    expect(await screen.findByText('Compliance console')).toBeDefined()
  })

  it('while the code is checked, the code field and Verify are disabled', async () => {
    // Arrange: the check never answers.
    server.use(http.post(api('/auth/mfa'), () => delay('infinite')))
    const { codeField, typeCode } = await setup()

    // Act
    await typeCode('123456')

    // Assert
    expect(await screen.findByRole('button', { name: 'Verifying…' })).toHaveProperty('disabled', true)
    expect(codeField()).toHaveProperty('disabled', true)
  })

  it('if the check fails, the code stays and Verify tries it again', async () => {
    // Arrange
    server.use(http.post(api('/auth/mfa'), () => unavailable('Service unavailable'), { once: true }))
    const { user, typeCode } = await setup()
    await typeCode('123456')
    expect((await screen.findByRole('alert')).textContent).toBe('We couldn’t check the code. Try again.')

    // Act
    await user.click(screen.getByRole('button', { name: 'Verify' }))

    // Assert
    expect(await screen.findByText('Global dashboard')).toBeDefined()
  })

  it('if the sign-in has gone (Reset demo data), it goes back to sign in', async () => {
    // Arrange
    const { pasteCode } = await setup()
    reset()

    // Act
    await pasteCode('123456')

    // Assert
    expect(await screen.findByText('Sign-in page')).toBeDefined()
  })
})
