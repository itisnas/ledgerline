import { describe, expect, it } from 'vitest'
import { sendResetLink } from '@/web/api/auth'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'

startMockServer()

describe('forgot password', () => {
  it('answers the same whether or not the email has an account', async () => {
    // Arrange
    const known = await sendResetLink(DEMO_EMAIL.andrew)

    // Act
    const unknown = await sendResetLink('nobody@example.com')

    // Assert
    expect(unknown).toEqual(known)
  })

  it('turns away an address that is not an email', async () => {
    // Act
    const response = await sendRaw('POST', endpoints.sendResetLink.path, { email: 'andrew' })

    // Assert
    expect(response.status).toBe(400)
  })
})
