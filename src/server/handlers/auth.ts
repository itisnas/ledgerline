import { PROBLEM_CODE, endpoints, type MfaChallenge } from '@/contract'
import { isRightPassword } from '@/domain/account/accounts'
import { codeProblem } from '../guards'
import { route, routeWithBody } from '../http'
import { latency } from '../latency'
import { problem } from '../responses'
import { awaitSignInCode, endSession, finishSignIn, pendingSignInUserId } from '../store/session'
import { userById, userWithEmail } from '../store/users'

/** The spec's demo phone ending, shown for every user: no real code is sent. */
const CHALLENGE: MfaChallenge = { codeSentTo: '•••• ••• 4821' }

const noPendingSignIn = () =>
  problem(PROBLEM_CODE.no_pending_sign_in, { detail: 'Enter your email and password first.' })

export const authHandlers = [
  routeWithBody(endpoints.signIn, async ({ email, password }) => {
    await latency('critical')

    const user = userWithEmail(email)
    // One message for both cases, so the form never reveals which emails have accounts.
    if (!user || !isRightPassword(password)) return problem(PROBLEM_CODE.wrong_credentials)

    awaitSignInCode(user.id)

    return CHALLENGE
  }),

  route(endpoints.mfaChallenge, async () => {
    await latency('critical')

    if (!pendingSignInUserId()) return noPendingSignIn()

    return CHALLENGE
  }),

  routeWithBody(endpoints.verifyCode, async ({ code }) => {
    await latency('critical')

    const userId = pendingSignInUserId()
    if (!userId) return noPendingSignIn()

    const wrongCode = codeProblem(code)
    if (wrongCode) return wrongCode

    finishSignIn(userId)

    return userById(userId)
  }),

  route(endpoints.signOut, async () => {
    await latency('critical')

    endSession()

    return {}
  }),
]
