import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { signIn as signInRequest, signOut, verifyCode as verify } from '@/web/api/auth'
import { ApiError, apiClient } from '@/web/api/client'
import { endpoints } from '@/contract'
import { reloadFromStorage, reset } from '../store/db'
import { api } from '../http'
import { handlers } from './index'
import { sendRaw } from '@/test/raw-request'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())

const failure = (request: Promise<unknown>) =>
  request.then(
    () => undefined,
    (e: ApiError) => e,
  )
const signIn = (email: string, password: string) => signInRequest({ email, password })

describe('sign in', () => {
  it('a new visitor is signed out', async () => {
    // Act
    const error = await failure(apiClient.get(endpoints.me))

    // Assert
    expect(error?.status).toBe(401)
  })

  it('the right email and password ask for a code', async () => {
    // Act
    const challenge = await signIn('andrew@acmecorp.co.uk', 'demo1234')

    // Assert
    expect(challenge.codeSentTo).toBe('•••• ••• 4821')
    expect(await apiClient.get(endpoints.mfaChallenge)).toEqual(challenge)
  })

  it('the email is not case sensitive', async () => {
    // Act
    const challenge = await signIn('Nadia@Ledgerline.io', 'demo1234')

    // Assert
    expect(challenge.codeSentTo).toBeDefined()
  })

  it('a wrong password is refused with one message that doesn’t say which part was wrong', async () => {
    // Act
    const error = await failure(signIn('andrew@acmecorp.co.uk', 'nope'))

    // Assert
    expect(error?.status).toBe(401)
    expect(error?.message).toBe('That email and password don’t match.')
  })

  it('an unknown email gets the same message', async () => {
    // Act
    const error = await failure(signIn('who@example.com', 'demo1234'))

    // Assert
    expect(error?.message).toBe('That email and password don’t match.')
  })

  it('a body that isn’t JSON is a bad request, not a crash', async () => {
    // Act
    const response = await fetch(new URL(api('/auth/sign-in'), location.origin), { method: 'POST', body: 'nope' })

    // Assert
    expect(response.status).toBe(400)
  })

  it('a body without an email and password is a bad request', async () => {
    // Act
    const response = await sendRaw('POST', '/auth/sign-in', { email: 42 })

    // Assert
    expect(response.status).toBe(400)
  })
})

describe('two-step verification', () => {
  it('any six digits sign Andrew in', async () => {
    // Arrange
    await signIn('andrew@acmecorp.co.uk', 'demo1234')

    // Act
    const me = await verify('123456')

    // Assert
    expect(me.name).toBe('Andrew Mensah')
  })

  it('the session survives a refresh', async () => {
    // Arrange
    await signIn('andrew@acmecorp.co.uk', 'demo1234')
    await verify('123456')

    // Act
    reloadFromStorage()

    // Assert
    expect((await apiClient.get(endpoints.me)).id).toBe('u-andrew')
  })

  it('the code can only be used once', async () => {
    // Arrange
    await signIn('andrew@acmecorp.co.uk', 'demo1234')
    await verify('123456')

    // Act
    const error = await failure(verify('123456'))

    // Assert
    expect(error?.status).toBe(401)
  })

  it('anything but six digits is refused', async () => {
    // Arrange
    await signIn('andrew@acmecorp.co.uk', 'demo1234')

    // Act
    const error = await failure(verify('12a456'))

    // Assert
    expect(error?.status).toBe(422)
    expect(error?.message).toBe('Enter the 6-digit code.')
  })

  it('without a sign-in first, there is no code to check', async () => {
    // Act
    const challenge = await failure(apiClient.get(endpoints.mfaChallenge))
    const verified = await failure(verify('123456'))

    // Assert
    expect(challenge?.status).toBe(401)
    expect(verified?.status).toBe(401)
  })
})

describe('sign out', () => {
  it('ends the session, so the next request is signed out', async () => {
    // Arrange
    await signIn('andrew@acmecorp.co.uk', 'demo1234')
    await verify('123456')

    // Act
    await signOut()

    // Assert
    const error = await failure(apiClient.get(endpoints.me))
    expect(error?.status).toBe(401)
  })
})
