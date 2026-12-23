import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { resendEmailCode, signUp, verifyEmail } from '@/web/api/auth'
import { ApiError, apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints, type SignUpRequest } from '@/contract'
import { sendRaw } from '@/test/raw-request'
import { reset } from '../store/db'
import { handlers } from './index'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())

const failure = (request: Promise<unknown>) =>
  request.then(
    () => undefined,
    (e: ApiError) => e,
  )

const SAM: SignUpRequest = {
  name: 'Sam Patel',
  email: 'sam@northlightstudio.co.uk',
  phone: '+44 7700 900318',
  password: 'northlight-2026',
  acceptedTerms: true,
}

const newcomer = (overrides: Partial<SignUpRequest> = {}): SignUpRequest => ({
  ...SAM,
  name: 'Priya Shah',
  email: 'priya@example.com',
  ...overrides,
})

describe('sign up', () => {
  it('sends a code to the email given', async () => {
    // Act
    const challenge = await signUp(SAM)

    // Assert
    expect(challenge.codeSentTo).toBe('sam@northlightstudio.co.uk')
    expect(await apiClient.get(endpoints.emailChallenge)).toEqual(challenge)
  })

  it('there is no code to enter before signing up', async () => {
    // Act
    const error = await failure(apiClient.get(endpoints.emailChallenge))

    // Assert
    expect(error?.status).toBe(401)
  })

  it('an email that already has an account is refused', async () => {
    // Act
    const error = await failure(signUp(newcomer({ email: DEMO_EMAIL.andrew })))

    // Assert
    expect(error?.status).toBe(409)
    expect(error?.message).toBe('An account with this email already exists.')
  })

  it('refuses a short password and terms not accepted, naming each field', async () => {
    // Act
    const response = await sendRaw('POST', endpoints.signUp.path, { ...SAM, password: 'short', acceptedTerms: false })

    // Assert
    expect(response.status).toBe(400)
    const { errors } = (await response.json()) as { errors: Record<string, string> }
    expect(Object.keys(errors).toSorted()).toEqual(['acceptedTerms', 'password'])
  })
})

describe('verify email', () => {
  it('Sam lands signed in, with his Draft application, Northlight Studio, 0 of 7', async () => {
    // Arrange
    await signUp(SAM)

    // Act
    const me = await verifyEmail('123456')

    // Assert
    expect(me.name).toBe('Sam Patel')
    expect(await apiClient.get(endpoints.me)).toEqual(me)
    const entities = await apiClient.get(endpoints.entities)
    expect(entities).toHaveLength(1)
    expect(entities[0]).toMatchObject({ name: 'Northlight Studio', status: 'Draft', sectionsComplete: 0 })
  })

  it('Sam can sign up again, so the presenter can repeat the journey', async () => {
    // Arrange
    await signUp(SAM)
    await verifyEmail('123456')

    // Act
    await signUp(SAM)
    const me = await verifyEmail('654321')

    // Assert
    expect(me.email).toBe(SAM.email)
    expect(await apiClient.get(endpoints.entities)).toHaveLength(1)
  })

  it('anyone else gets a new account and a Draft application named after them', async () => {
    // Arrange
    await signUp(newcomer())

    // Act
    const me = await verifyEmail('123456')

    // Assert
    expect(me).toMatchObject({
      name: 'Priya Shah',
      email: 'priya@example.com',
      phone: '+44 7700 900318',
      kind: 'client',
    })
    const entities = await apiClient.get(endpoints.entities)
    expect(entities.map((e) => [e.name, e.status, e.sectionsComplete])).toEqual([['Priya’s business', 'Draft', 0]])
    const applications = await apiClient.get(endpoints.applications)
    expect(applications.map((a) => [a.id, a.entityName, a.status])).toEqual([
      [entities[0].id, 'Priya’s business', 'Draft'],
    ])
  })

  it('their email then has an account', async () => {
    // Arrange
    await signUp(newcomer())
    await verifyEmail('123456')

    // Act
    const error = await failure(signUp(newcomer()))

    // Assert
    expect(error?.status).toBe(409)
  })

  it('a code that isn’t six digits is refused', async () => {
    // Arrange
    await signUp(SAM)

    // Act
    const error = await failure(verifyEmail('12345'))

    // Assert
    expect(error?.status).toBe(422)
    expect(error?.message).toBe('Enter the 6-digit code.')
  })

  it('needs a sign-up first', async () => {
    // Act
    const error = await failure(verifyEmail('123456'))

    // Assert
    expect(error?.status).toBe(401)
  })

  it('a used code can’t be entered again', async () => {
    // Arrange
    await signUp(SAM)
    await verifyEmail('123456')

    // Act
    const error = await failure(apiClient.get(endpoints.emailChallenge))

    // Assert
    expect(error?.status).toBe(401)
  })
})

describe('resend code', () => {
  it('sends a new code to the same email', async () => {
    // Arrange
    await signUp(SAM)

    // Act
    const challenge = await resendEmailCode()

    // Assert
    expect(challenge.codeSentTo).toBe(SAM.email)
  })

  it('needs a sign-up first', async () => {
    // Act
    const error = await failure(resendEmailCode())

    // Assert
    expect(error?.status).toBe(401)
  })
})

describe('each user sees only their own entities', () => {
  it('Sam doesn’t see Andrew’s entities or their activity', async () => {
    // Arrange
    await signUp(SAM)
    await verifyEmail('123456')

    // Act
    const activity = await apiClient.get(endpoints.activity)

    // Assert
    expect(activity).toEqual([])
  })
})
