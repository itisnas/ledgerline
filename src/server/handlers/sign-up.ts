import { endpoints, type EmailChallenge, type Me } from '@/contract'
import { firstBusinessName, signUpDetails, type SignUpDetails } from '@/domain/account/accounts'
import { SAM_ID } from '../seeds/user-ids'
import { route, routeWithBody } from '../http'
import { latency } from '../latency'
import { problem } from '../responses'
import { startDraft } from '../store/applications'
import { awaitSignUpCode, finishSignUp, pendingSignUp } from '../store/session'
import { addUser, userWithEmail } from '../store/users'
import { codeProblem } from '../guards'

const noPendingSignUp = () => problem(401, 'Sign up again', { detail: 'Fill in the sign-up form first.' })

const challengeFor = (pending: SignUpDetails): EmailChallenge => ({ codeSentTo: pending.email })

function pendingChallenge() {
  const pending = pendingSignUp()

  return pending ? challengeFor(pending) : noPendingSignUp()
}

/** Sam is the demo's first-time user, so his email may sign up again and again (decisions: sign-up). */
function isTaken(email: string) {
  const user = userWithEmail(email)

  return user !== undefined && user.id !== SAM_ID
}

/** A new client and their first Draft application. */
function createAccount(pending: SignUpDetails): Me {
  const user: Me = { id: `u-${crypto.randomUUID()}`, ...pending, kind: 'client' }

  addUser(user)
  startDraft(user.id, firstBusinessName(pending.name))

  return user
}

export const signUpHandlers = [
  routeWithBody(endpoints.signUp, async (request) => {
    await latency('critical')

    if (isTaken(request.email)) return problem(409, 'An account with this email already exists.')

    const pending = signUpDetails(request)
    awaitSignUpCode(pending)

    return challengeFor(pending)
  }),

  route(endpoints.emailChallenge, async () => {
    await latency('critical')

    return pendingChallenge()
  }),

  // No code is really sent, so a resend only needs to confirm where it went.
  route(endpoints.resendEmailCode, async () => {
    await latency('critical')

    return pendingChallenge()
  }),

  routeWithBody(endpoints.verifyEmail, async ({ code }) => {
    await latency('critical')

    const pending = pendingSignUp()
    if (!pending) return noPendingSignUp()

    const wrongCode = codeProblem(code)
    if (wrongCode) return wrongCode

    // Sam's account is seeded, so only a new email creates one.
    const user = userWithEmail(pending.email) ?? createAccount(pending)
    finishSignUp(user.id)

    return user
  }),
]
