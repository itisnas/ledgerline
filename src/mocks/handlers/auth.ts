import { HttpResponse, http } from 'msw'
import { DEMO_PASSWORD, type MfaChallenge, type MfaRequest, type SignInRequest } from '@/api/types'
import { read, write } from '../db'
import { api, latency } from '../http'
import { problem } from '../responses'

/** The spec's demo phone ending, shown for every user: no real code is sent. */
const CHALLENGE: MfaChallenge = { codeSentTo: '•••• ••• 4821' }

function isSignInRequest(body: unknown): body is SignInRequest {
  const { email, password } = (body ?? {}) as Partial<SignInRequest>
  return typeof email === 'string' && typeof password === 'string'
}

function isMfaRequest(body: unknown): body is MfaRequest {
  return typeof (body as Partial<MfaRequest> | null)?.code === 'string'
}

function userWithEmail(email: string) {
  return read().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
}

/** The request body as sent; null if it isn't JSON, so the checks below refuse it with a 400. */
function bodyOf(request: Request): Promise<unknown> {
  return request.json().catch(() => null)
}

const noPendingSignIn = () => problem(401, 'Sign in again', { detail: 'Enter your email and password first.' })

export const authHandlers = [
  http.post(api('/auth/sign-in'), async ({ request }) => {
    await latency('critical')
    const body = await bodyOf(request)
    if (!isSignInRequest(body)) return problem(400, 'Send an email and password')

    const user = userWithEmail(body.email)
    // One message for both cases, so the form never reveals which emails have accounts.
    if (!user || body.password !== DEMO_PASSWORD) return problem(401, 'That email and password don’t match.')

    write((db) => {
      db.pendingSignInUserId = user.id
    })
    return HttpResponse.json(CHALLENGE)
  }),

  http.get(api('/auth/mfa'), async () => {
    await latency('critical')
    if (!read().pendingSignInUserId) return noPendingSignIn()
    return HttpResponse.json(CHALLENGE)
  }),

  http.post(api('/auth/mfa'), async ({ request }) => {
    await latency('critical')
    const body = await bodyOf(request)
    const userId = read().pendingSignInUserId
    if (!userId) return noPendingSignIn()
    // Any six digits are accepted (spec: mocked authentication).
    if (!isMfaRequest(body) || !/^\d{6}$/.test(body.code)) return problem(422, 'Enter the 6-digit code.')

    write((db) => {
      db.sessionUserId = userId
      db.pendingSignInUserId = null
    })
    return HttpResponse.json(read().users.find((u) => u.id === userId))
  }),
]
