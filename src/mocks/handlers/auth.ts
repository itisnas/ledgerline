import { DEMO_PASSWORD, endpoints, type MfaChallenge } from '@/api/contract'
import { read, write } from '../db'
import { latency, route, routeWithBody } from '../http'
import { problem } from '../responses'

/** The spec's demo phone ending, shown for every user: no real code is sent. */
const CHALLENGE: MfaChallenge = { codeSentTo: '•••• ••• 4821' }

export function userWithEmail(email: string) {
  return read().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
}

function signedInUser(userId: string) {
  const user = read().users.find((u) => u.id === userId)
  if (!user) throw new Error(`The pending sign-in names an unknown user, ${userId}`)
  return user
}

/** Any six digits are accepted (spec: mocked authentication); anything else is a 422. */
export function codeProblem(code: string) {
  return /^\d{6}$/.test(code) ? undefined : problem(422, 'Enter the 6-digit code.')
}

const noPendingSignIn = () => problem(401, 'Sign in again', { detail: 'Enter your email and password first.' })

export const authHandlers = [
  routeWithBody(endpoints.signIn, async ({ email, password }) => {
    await latency('critical')
    const user = userWithEmail(email)
    // One message for both cases, so the form never reveals which emails have accounts.
    if (!user || password !== DEMO_PASSWORD) return problem(401, 'That email and password don’t match.')

    write((db) => {
      db.pendingSignInUserId = user.id
    })
    return CHALLENGE
  }),

  route(endpoints.mfaChallenge, async () => {
    await latency('critical')
    if (!read().pendingSignInUserId) return noPendingSignIn()
    return CHALLENGE
  }),

  routeWithBody(endpoints.verifyCode, async ({ code }) => {
    await latency('critical')
    const userId = read().pendingSignInUserId
    if (!userId) return noPendingSignIn()
    const wrongCode = codeProblem(code)
    if (wrongCode) return wrongCode

    write((db) => {
      db.sessionUserId = userId
      db.pendingSignInUserId = null
    })
    return signedInUser(userId)
  }),
]
